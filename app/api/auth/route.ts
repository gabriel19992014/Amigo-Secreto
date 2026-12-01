import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  getCurrentAccount,
  makePasswordHash,
  removeSession,
  SESSION_COOKIE,
} from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
}

export async function GET(request: NextRequest) {
  const account = getCurrentAccount(request);
  return NextResponse.json({ account });
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Envie os dados da conta em JSON válido." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Dados da conta inválidos." }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;
  const displayName =
    typeof body.displayName === "string" ? body.displayName.trim() : "";
  if (displayName.length < 2 || displayName.length > 40) {
    return NextResponse.json(
      { error: "Escolha um nome de 2 a 40 caracteres." },
      { status: 400 },
    );
  }

  const existingName = db
    .prepare("SELECT id FROM accounts WHERE LOWER(display_name) = LOWER(?)")
    .get(displayName);
  if (existingName) {
    return NextResponse.json(
      { error: "Esse nome já está sendo usado. Escolha outro nome." },
      { status: 409 },
    );
  }

  const email = `temp-${randomBytes(10).toString("hex")}@sorteio.local`;
  const salt = randomBytes(16).toString("hex");
  const passwordHash = await makePasswordHash(randomBytes(32).toString("hex"), salt);
  const result = db
    .prepare(
      "INSERT INTO accounts (email, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?)",
    )
    .run(email, displayName, passwordHash, salt);
  const accountId = Number(result.lastInsertRowid);
  const token = createSession(accountId);
  const response = NextResponse.json({
    account: { id: accountId, email, displayName },
  });
  setSessionCookie(response, token);
  return response;
}

export async function DELETE(request: NextRequest) {
  const account = getCurrentAccount(request);
  removeSession(request);
  if (account) {
    db.transaction(() => {
      db.prepare("DELETE FROM events WHERE owner_id = ?").run(account.id);
      db.prepare("DELETE FROM accounts WHERE id = ?").run(account.id);
    }).immediate();
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
