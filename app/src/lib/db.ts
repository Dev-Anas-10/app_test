import 'server-only';
import { Pool, types, type PoolClient, type QueryResultRow } from 'pg';

// Money and rates have few enough digits to be exact as JavaScript numbers.
types.setTypeParser(types.builtins.NUMERIC, (value) => Number(value));

// Kept on globalThis so that hot reloading does not open a new pool each time.
const globalForDb = globalThis as typeof globalThis & { luveraAppPool?: Pool };

function getPool(): Pool {
  if (!globalForDb.luveraAppPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set.');

    const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
    pool.on('error', (error) => console.error('Idle database connection failed:', error));
    globalForDb.luveraAppPool = pool;
  }
  return globalForDb.luveraAppPool;
}

export async function query<Row extends QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<Row[]> {
  const result = await getPool().query<Row>(text, values);
  return result.rows;
}

/** Runs `work` in one transaction: everything is saved, or nothing is. */
export async function transaction(work: (client: PoolClient) => Promise<void>): Promise<void> {
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query('BEGIN');
    await work(client);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError: Error) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}
