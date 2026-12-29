import 'server-only';
import { scrypt, timingSafeEqual } from 'node:crypto';

/** Checks a password against a hash written by scripts/create-admin.mjs. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, n, r, p, salt, key] = stored.split('$');
  if (algorithm !== 'scrypt' || !n || !r || !p || !salt || !key) return false;

  const expected = Buffer.from(key, 'base64');
  const options = { N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * Number(n) * Number(r) };

  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, Buffer.from(salt, 'base64'), expected.length, options, (error, derived) =>
      error ? reject(error) : resolve(derived),
    );
  });
  return timingSafeEqual(actual, expected);
}

/** A hash no password matches, so unknown emails take as long as known ones. */
export const UNMATCHABLE_HASH = `scrypt$65536$8$2$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(64).toString('base64')}`;
