import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Signs text so that it can be trusted when a browser sends it back. The
 * purpose keeps a signature made for one use from being accepted for another,
 * including the admin dashboard, which may share the same secret.
 */
export function sign(purpose: string, text: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters.');
  }
  return createHmac('sha256', secret).update(`customer:${purpose}:${text}`).digest('base64url');
}

export function isSigned(purpose: string, text: string, signature: string): boolean {
  const expected = Buffer.from(sign(purpose, text));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
