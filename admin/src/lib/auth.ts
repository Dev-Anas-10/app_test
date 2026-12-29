import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { query } from './db';
import { isUuid } from './form';

const COOKIE_NAME = 'luvera_admin_session';
const SESSION_HOURS = 12;

export interface Admin {
  id: string;
  full_name: string;
  email: string;
}

/**
 * The password hash is part of the signed text, so changing the password
 * signs out every existing session.
 */
function sign(userId: string, expiresAt: string, passwordHash: string): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be set to at least 32 characters.');
  }
  return createHmac('sha256', secret).update(`${userId}.${expiresAt}.${passwordHash}`).digest();
}

export async function startSession(userId: string, passwordHash: string): Promise<void> {
  const maxAge = SESSION_HOURS * 60 * 60;
  const expiresAt = String(Date.now() + maxAge * 1000);
  const signature = sign(userId, expiresAt, passwordHash).toString('base64url');
  // Browsers drop secure cookies on plain HTTP, so this turns on by itself with HTTPS.
  const isHttps = (await headers()).get('x-forwarded-proto') === 'https';

  (await cookies()).set(COOKIE_NAME, `${userId}.${expiresAt}.${signature}`, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'strict',
    path: '/',
    maxAge,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** The signed-in admin, checked against the database once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const [userId, expiresAt, signature] = token?.split('.') ?? [];
  if (!userId || !expiresAt || !signature || !isUuid(userId)) return null;
  if (!(Number(expiresAt) > Date.now())) return null;

  const [user] = await query<Admin & { password_hash: string }>(
    `SELECT id, full_name, email, password_hash
     FROM users
     WHERE id = $1 AND role = 'admin' AND password_hash IS NOT NULL`,
    [userId],
  );
  if (!user) return null;

  const expected = sign(userId, expiresAt, user.password_hash);
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  return { id: user.id, full_name: user.full_name, email: user.email };
});

/** Call this first in every page, action and route that needs an admin. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect('/login');
  return admin;
}
