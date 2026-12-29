import 'server-only';
import { Pool, types, type PoolClient, type QueryResultRow } from 'pg';

// Money and rates have few enough digits to be exact as JavaScript numbers.
types.setTypeParser(types.builtins.NUMERIC, (value) => Number(value));
// Keep dates as 'YYYY-MM-DD' so that no time zone can shift them.
types.setTypeParser(types.builtins.DATE, (value) => value);

// Kept on globalThis so that hot reloading does not open a new pool each time.
const globalForDb = globalThis as typeof globalThis & { luveraAdminPool?: Pool };

function getPool(): Pool {
  if (!globalForDb.luveraAdminPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set.');

    const pool = new Pool({ connectionString, max: 10 });
    pool.on('error', (error) => console.error('Idle database connection failed:', error));
    globalForDb.luveraAdminPool = pool;
  }
  return globalForDb.luveraAdminPool;
}

export async function query<Row extends QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<Row[]> {
  const result = await getPool().query<Row>(text, values);
  return result.rows;
}

/** Runs `work` in one transaction: everything is saved, or nothing is. */
export async function transaction<Result>(
  work: (client: PoolClient) => Promise<Result>,
): Promise<Result> {
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError: Error) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}
