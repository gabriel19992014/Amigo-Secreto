import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccount } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const account = getCurrentAccount(request);
  if (!account) {
    return NextResponse.json({ error: "Entre na sua conta para continuar." }, { status: 401 });
  }

  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
  }

  const event = db
    .prepare(
      `SELECT events.id, events.name, events.invite_code AS inviteCode,
              events.drawn_at AS drawnAt, events.owner_id = ? AS isOwner,
              events.gift_budget AS giftBudget, events.gift_options AS giftOptions
       FROM events
       JOIN participants ON participants.event_id = events.id
       WHERE events.id = ? AND participants.account_id = ?`,
    )
    .get(account.id, eventId, account.id) as
    | {
        id: number;
        name: string;
        inviteCode: string;
        drawnAt: string | null;
        isOwner: number;
        giftBudget: number | null;
        giftOptions: string | null;
      }
    | undefined;

  if (!event) {
    return NextResponse.json({ error: "Grupo não encontrado." }, { status: 404 });
  }

  const participants = (
    db
    .prepare(
      `SELECT accounts.display_name AS displayName,
              participants.account_id = ? AS isYou,
              participants.confirmed AS confirmed
       FROM participants
       JOIN accounts ON accounts.id = participants.account_id
       WHERE participants.event_id = ?
       ORDER BY accounts.display_name COLLATE NOCASE`,
    )
    .all(account.id, eventId) as {
      displayName: string;
      isYou: number;
      confirmed: number;
    }[]
  ).map((participant) => ({
    ...participant,
    isYou: Boolean(participant.isYou),
    confirmed: Boolean(participant.confirmed),
  }));
  const assignment = event.drawnAt
    ? db
        .prepare(
          `SELECT accounts.display_name AS displayName
           FROM assignments
           JOIN accounts ON accounts.id = assignments.recipient_id
           WHERE assignments.event_id = ? AND assignments.giver_id = ?`,
        )
        .get(eventId, account.id)
    : null;

  if (assignment) {
    db.transaction(() => {
      db.prepare(
        "UPDATE participants SET viewed_at = CURRENT_TIMESTAMP WHERE event_id = ? AND account_id = ?",
      ).run(eventId, account.id);

      const status = db
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM participants WHERE event_id = ?) AS participantCount,
             (SELECT COUNT(*) FROM assignments WHERE event_id = ?) AS assignmentCount,
             (SELECT COUNT(*) FROM participants WHERE event_id = ? AND viewed_at IS NOT NULL) AS viewedCount`,
        )
        .get(eventId, eventId, eventId) as {
          participantCount: number;
          assignmentCount: number;
          viewedCount: number;
        };

      if (
        status.participantCount > 0 &&
        status.participantCount === status.assignmentCount &&
        status.participantCount === status.viewedCount
      ) {
        const participantIds = db
          .prepare("SELECT account_id AS accountId FROM participants WHERE event_id = ?")
          .all(eventId) as { accountId: number }[];
        db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
        participantIds.forEach(({ accountId }) => {
          db.prepare("DELETE FROM accounts WHERE id = ?").run(accountId);
        });
      }
    }).immediate();
  }

  return NextResponse.json({
    event: { ...event, isOwner: Boolean(event.isOwner) },
    participants,
    assignment: assignment ?? null,
  });
}
