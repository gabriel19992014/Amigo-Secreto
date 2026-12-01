import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

const scryptAsync = promisify(scrypt);
export const SESSION_COOKIE = "amigo_oculto_session";
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

export type Account = {
  id: number;
  email: string;
  displayName: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function makePasswordHash(password: string, salt: string) {
  const hash = (await scryptAsync(password, salt, 64)) as Buffer;
  return hash.toString("hex");
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
) {
  const actual = Buffer.from(await makePasswordHash(password, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createSession(accountId: number) {
  const token = randomBytes(32).toString("base64url");
  db.prepare(
    "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)",
  ).run(hashToken(token), accountId, Date.now() + SESSION_DURATION);
  return token;
}

export function getCurrentAccount(request: NextRequest): Account | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = db
    .prepare(
      `SELECT accounts.id, accounts.email, accounts.display_name AS displayName,
              sessions.expires_at AS expiresAt, sessions.token_hash AS tokenHash
       FROM sessions JOIN accounts ON accounts.id = sessions.account_id
       WHERE sessions.token_hash = ?`,
    )
    .get(hashToken(token)) as
    | (Account & { expiresAt: number; tokenHash: string })
    | undefined;

  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(session.tokenHash);
    return null;
  }

  return {
    id: session.id,
    email: session.email,
    displayName: session.displayName,
  };
}

export function removeSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  }
}
