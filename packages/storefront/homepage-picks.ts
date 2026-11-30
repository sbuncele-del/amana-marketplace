import 'server-only';
import { Pool } from 'pg';

let pool: Pool | undefined;
let schema: Promise<unknown> | undefined;

async function database() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) return null;
  pool ??= new Pool({ connectionString, max: 2, connectionTimeoutMillis: 2000, query_timeout: 2500 });
  schema ??= pool.query(`
    CREATE TABLE IF NOT EXISTS storefront_homepage_picks (
      market text PRIMARY KEY,
      slugs text[] NOT NULL
    )
  `).catch(error => {
    schema = undefined;
    throw error;
  });
  await schema;
  return pool;
}

export async function readHomepagePicks(market: 'ZA' | 'TN'): Promise<string[]> {
  try {
    const db = await database();
    const result = await db?.query<{ slugs: string[] }>(
      'SELECT slugs FROM storefront_homepage_picks WHERE market = $1', [market],
    );
    return result?.rows[0]?.slugs ?? [];
  } catch (error) {
    console.error('[homepage picks] Read failed', market, error);
    return [];
  }
}

export async function saveHomepagePicks(market: 'ZA' | 'TN', slugs: string[], previous: string[]) {
  if (!slugs.length || slugs.join(',') === previous.join(',')) return;
  try {
    const db = await database();
    await db?.query(`
      INSERT INTO storefront_homepage_picks (market, slugs) VALUES ($1, $2)
      ON CONFLICT (market) DO UPDATE SET slugs = EXCLUDED.slugs
      WHERE storefront_homepage_picks.slugs = $3::text[]
    `, [market, slugs, previous]);
  } catch (error) {
    console.error('[homepage picks] Save failed', market, error);
  }
}
