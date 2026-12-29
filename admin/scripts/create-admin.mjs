// Creates an admin account, or resets the password of an existing account and
// makes it an admin. Run with: npm run create-admin
import { randomBytes, scrypt } from 'node:crypto';
import readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import { promisify } from 'node:util';
import pg from 'pg';

const MIN_PASSWORD_LENGTH = 12;

// src/lib/password.ts reads these values back from the stored hash.
const N = 65536;
const r = 8;
const p = 2;

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await promisify(scrypt)(password, salt, 64, { N, r, p, maxmem: 256 * N * r });
  return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
}

let muted = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!muted) process.stdout.write(chunk, encoding);
    done();
  },
});
const prompt = readline.createInterface({ input: process.stdin, output, terminal: true });

async function askHidden(question) {
  const answer = prompt.question(question);
  muted = true;
  const value = await answer;
  muted = false;
  process.stdout.write('\n');
  return value;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing from .env');

  const fullName = (await prompt.question('Full name: ')).trim();
  const email = (await prompt.question('Email: ')).trim().toLowerCase();
  const password = await askHidden(`Password (at least ${MIN_PASSWORD_LENGTH} characters): `);
  const repeated = await askHidden('Repeat password: ');

  if (!fullName || !/^\S+@\S+$/.test(email)) throw new Error('Enter a name and a valid email.');
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error('The password is too short.');
  if (password !== repeated) throw new Error('The passwords do not match.');

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             password_hash = EXCLUDED.password_hash,
             role = 'admin'`,
      [fullName, email, await hashPassword(password)],
    );
  } finally {
    await client.end();
  }
  console.log(`Admin account ready: ${email}`);
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  prompt.close();
}
