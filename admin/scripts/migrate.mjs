// Applies the database migrations that have not run yet, in order. The app
// container runs this each time it starts.
//
//   node scripts/migrate.mjs <folder with the migrations>
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const LOCK_ID = 7203118;

/** Databases older than this script have no record of what was applied. */
async function detectApplied(client) {
  const { rows } = await client.query(`
    SELECT to_regclass('public.order_events') IS NOT NULL AS has_first_six,
           EXISTS (SELECT 1 FROM pg_constraint
                   WHERE conname = 'orders_contact_known_when_paying') AS has_seventh`);
  const [{ has_first_six: hasFirstSix, has_seventh: hasSeventh }] = rows;
  if (hasSeventh) return 7;
  return hasFirstSix ? 6 : 0;
}

async function main() {
  const folder = process.argv[2];
  if (!folder) throw new Error('Give the migrations folder.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');

  const names = (await readdir(folder)).filter((name) => name.endsWith('.up.sql')).sort();
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);

    const { rows } = await client.query("SELECT to_regclass('public.applied_migrations') AS found");
    if (!rows[0].found) {
      const count = await detectApplied(client);
      await client.query('BEGIN');
      await client.query(`CREATE TABLE applied_migrations (
        name        text        PRIMARY KEY,
        applied_at  timestamptz NOT NULL DEFAULT now()
      )`);
      await client.query('INSERT INTO applied_migrations (name) SELECT unnest($1::text[])', [
        names.slice(0, count),
      ]);
      await client.query('COMMIT');
    }

    const applied = await client.query('SELECT name FROM applied_migrations');
    const done = new Set(applied.rows.map((row) => row.name));
    for (const name of names.filter((item) => !done.has(item))) {
      const sql = await readFile(path.join(folder, name), 'utf8');
      const record = `INSERT INTO applied_migrations (name) VALUES (${client.escapeLiteral(name)});`;
      // Recorded inside the file's own transaction, so it is all or nothing.
      const withRecord = sql.replace(/COMMIT;\s*$/, () => `${record}\nCOMMIT;`);
      if (withRecord === sql) throw new Error(`${name} must end with COMMIT;`);
      await client.query(withRecord);
      console.log(`Applied ${name}`);
    }
    console.log('Database is up to date.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
});
