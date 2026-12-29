import 'server-only';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { query } from './db';
import { isSigned, sign } from './signing';

const COOKIE_NAME = 'luvera_session';
const SESSION_DAYS = 30;
const UUID = /^[0-9a-f-]{36}$/i;

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  governorate: string | null;
  address: string | null;
}

/** Changing the password changes this text, which signs out older sessions. */
function sessionText(userId: string, expiresAt: string, passwordHash: string | null): string {
  return `${userId}.${expiresAt}.${passwordHash ?? ''}`;
}

export async function startSession(userId: string, passwordHash: string | null): Promise<void> {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expiresAt = String(Date.now() + maxAge * 1000);
  const signature = sign('session', sessionText(userId, expiresAt, passwordHash));
  // Browsers drop secure cookies on plain HTTP, so this turns on by itself with HTTPS.
  const isHttps = (await headers()).get('x-forwarded-proto') === 'https';

  (await cookies()).set(COOKIE_NAME, `${userId}.${expiresAt}.${signature}`, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [userId]);
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** The signed-in customer, checked against the database once per request. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const [userId, expiresAt, signature] = token?.split('.') ?? [];
  if (!userId || !expiresAt || !signature || !UUID.test(userId)) return null;
  if (!(Number(expiresAt) > Date.now())) return null;

  const [row] = await query<User & { password_hash: string | null }>(
    `SELECT id, full_name, email, phone, governorate, address, password_hash
     FROM users
     WHERE id = $1`,
    [userId],
  );
  if (!row) return null;

  const { password_hash: passwordHash, ...user } = row;
  return isSigned('session', sessionText(userId, expiresAt, passwordHash), signature) ? user : null;
});
