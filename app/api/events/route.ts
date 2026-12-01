import { randomBytes, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccount } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const account = getCurrentAccount(request);
  if (!account) {
    return NextResponse.json({ error: "Entre na sua conta para continuar." }, { status: 401 });
  }

  const events = db
    .prepare(
      `SELECT events.id, events.name, events.invite_code AS inviteCode,
              events.drawn_at AS drawnAt, events.owner_id = ? AS isOwner,
              COUNT(all_participants.account_id) AS participantCount
       FROM participants
       JOIN events ON events.id = participants.event_id
       LEFT JOIN participants AS all_participants
         ON all_participants.event_id = events.id
       WHERE participants.account_id = ?
       GROUP BY events.id
       ORDER BY events.created_at DESC`,
    )
    .all(account.id, account.id);
  return NextResponse.json({ events });
}

export async function POST(request: NextRequest) {
  const account = getCurrentAccount(request);
  if (!account) {
    return NextResponse.json({ error: "Entre na sua conta para continuar." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Envie os dados do grupo em JSON válido." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Dados do grupo inválidos." }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;

  if (body.action === "create") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { error: "O nome do grupo deve ter de 2 a 60 caracteres." },
        { status: 400 },
      );
    }
    const giftBudget = Number(body.giftBudget);
    if (!Number.isFinite(giftBudget) || giftBudget <= 0 || giftBudget > 100000) {
      return NextResponse.json(
        { error: "Informe um valor válido para o presente." },
        { status: 400 },
      );
    }
    const giftOptions = typeof body.giftOptions === "string"
      ? body.giftOptions.trim()
      : "";
    if (giftOptions.length < 3 || giftOptions.length > 500) {
      return NextResponse.json(
        { error: "Liste pelo menos uma sugestão de presente." },
        { status: 400 },
      );
    }

    const inviteCode = randomBytes(4).toString("hex").toUpperCase();
    const createEvent = db.transaction(() => {
      const event = db
        .prepare(
          "INSERT INTO events (name, invite_code, owner_id, gift_budget, gift_options) VALUES (?, ?, ?, ?, ?)",
        )
        .run(name, inviteCode, account.id, giftBudget, giftOptions);
      db.prepare("INSERT INTO participants (event_id, account_id) VALUES (?, ?)")
        .run(Number(event.lastInsertRowid), account.id);
      return Number(event.lastInsertRowid);
    });

    return NextResponse.json({ eventId: createEvent(), inviteCode });
  }

  if (body.action === "join") {
    const inviteCode =
      typeof body.inviteCode === "string" ? body.inviteCode.trim().toUpperCase() : "";
    const result = db.transaction(() => {
      const event = db
        .prepare("SELECT id, drawn_at AS drawnAt FROM events WHERE invite_code = ?")
        .get(inviteCode) as { id: number; drawnAt: string | null } | undefined;
      if (!event) return { status: "not-found" } as const;
      if (event.drawnAt) return { status: "drawn" } as const;
      const repeatedName = db
        .prepare(
          `SELECT 1
           FROM participants
           JOIN accounts ON accounts.id = participants.account_id
           WHERE participants.event_id = ?
             AND LOWER(accounts.display_name) = LOWER(?)`,
        )
        .get(event.id, account.displayName);
      if (repeatedName) return { status: "repeated-name" } as const;
      try {
        db.prepare("INSERT INTO participants (event_id, account_id) VALUES (?, ?)")
          .run(event.id, account.id);
      } catch (error) {
        if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
          return { status: "already-joined" } as const;
        }
        throw error;
      }
      return { status: "joined", eventId: event.id } as const;
    }).immediate();
    if (result.status === "not-found") {
      return NextResponse.json({ error: "Não encontramos esse código." }, { status: 404 });
    }
    if (result.status === "drawn") {
      return NextResponse.json(
        { error: "Esse sorteio já aconteceu e não aceita novas pessoas." },
        { status: 409 },
      );
    }
    if (result.status === "already-joined") {
      return NextResponse.json(
        { error: "Você já faz parte desse amigo oculto." },
        { status: 409 },
      );
    }
    if (result.status === "repeated-name") {
      return NextResponse.json(
        { error: "Esse nome já está no grupo. Cada pessoa precisa usar um nome diferente." },
        { status: 409 },
      );
    }
    return NextResponse.json({ eventId: result.eventId });
  }

  if (body.action === "confirm") {
    const eventId = Number(body.eventId);
    if (!Number.isSafeInteger(eventId) || eventId < 1) {
      return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
    }
    const membership = db
      .prepare(
        "SELECT event_id FROM participants WHERE event_id = ? AND account_id = ?",
      )
      .get(eventId, account.id);
    if (!membership) {
      return NextResponse.json({ error: "Você não participa deste grupo." }, { status: 403 });
    }
    db.prepare(
      "UPDATE participants SET confirmed = 1 WHERE event_id = ? AND account_id = ?",
    ).run(eventId, account.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "draw") {
    const eventId = Number(body.eventId);
    if (!Number.isSafeInteger(eventId) || eventId < 1) {
      return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
    }
    const drawResult = db.transaction(() => {
      const event = db
        .prepare("SELECT owner_id AS ownerId, drawn_at AS drawnAt FROM events WHERE id = ?")
        .get(eventId) as { ownerId: number; drawnAt: string | null } | undefined;
      if (!event) return "not-found";
      if (event.ownerId !== account.id) return "not-owner";
      if (event.drawnAt) return "already-drawn";

      const unconfirmed = db
        .prepare(
          "SELECT COUNT(*) AS count FROM participants WHERE event_id = ? AND confirmed = 0",
        )
        .get(eventId) as { count: number };
      if (unconfirmed.count > 0) return "waiting-confirmation";

      const participants = db
        .prepare("SELECT account_id AS accountId FROM participants WHERE event_id = ?")
        .all(eventId) as { accountId: number }[];
      if (participants.length < 2) return "too-few";
      if (participants.length % 2 !== 0) return "odd-count";

      const givers = participants.map(({ accountId }) => accountId);
      let recipients: number[] = [];
      for (let attempt = 0; attempt < 100; attempt++) {
        recipients = [...givers];
        for (let i = recipients.length - 1; i > 0; i--) {
          const j = randomInt(i + 1);
          [recipients[i], recipients[j]] = [recipients[j], recipients[i]];
        }
        if (!givers.some((giver, index) => giver === recipients[index])) break;
        recipients = [];
      }
      if (recipients.length === 0) return "no-derangement";

      const insert = db.prepare(
        "INSERT INTO assignments (event_id, giver_id, recipient_id) VALUES (?, ?, ?)",
      );
      givers.forEach((giver, index) => insert.run(eventId, giver, recipients[index]));
      db.prepare("UPDATE events SET drawn_at = CURRENT_TIMESTAMP WHERE id = ?").run(eventId);
      return "drawn";
    }).immediate();

    if (drawResult === "not-found") {
      return NextResponse.json({ error: "Grupo não encontrado." }, { status: 404 });
    }
    if (drawResult === "not-owner") {
      return NextResponse.json(
        { error: "Só quem criou o grupo pode iniciar o sorteio." },
        { status: 403 },
      );
    }
    if (drawResult === "already-drawn") {
      return NextResponse.json({ error: "Este sorteio já foi realizado." }, { status: 409 });
    }
    if (drawResult === "waiting-confirmation") {
      return NextResponse.json(
        { error: "Todas as pessoas precisam confirmar o valor e os presentes antes do sorteio." },
        { status: 409 },
      );
    }
    if (drawResult === "too-few") {
      return NextResponse.json(
        { error: "Convide pelo menos mais uma pessoa antes de sortear." },
        { status: 400 },
      );
    }
    if (drawResult === "odd-count") {
      return NextResponse.json(
        { error: "O sorteio só pode começar com um número par de participantes." },
        { status: 400 },
      );
    }
    if (drawResult === "no-derangement") {
      return NextResponse.json(
        { error: "Não foi possível gerar um sorteio válido. Tente novamente." },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
