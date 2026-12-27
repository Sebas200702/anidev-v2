/**
 * Copies magazine data from the producer tables into `magazine`.
 *
 * Usage:
 *   bun scripts/copy-magazines.ts
 *
 * @remarks Repeatable and upsert only: it inserts missing magazines and fills
 * empty columns, never overwrites a written value and never deletes. A company
 * and a magazine share a producer row, so the company's logo, founding date,
 * about and website are never copied. Targets whatever `DATABASE_URL` points
 * to; migration `0058_magazine` must be applied first. A later serialization
 * rename does not reach `magazine.name`: the scraper owns renames.
 */
import { Pool } from 'pg'

/** Name: the commonest serialization title, else the first `Default` one. */
const MAGAZINES_SQL = `
  WITH serial AS (
    SELECT mp.producer_id, m.serialization AS title, count(*) AS uses
    FROM manga_producer mp JOIN manga m ON m.mal_id = mp.manga_id
    WHERE m.serialization IS NOT NULL
    GROUP BY mp.producer_id, m.serialization
  ), names AS (
    SELECT DISTINCT ON (t.producer_id) t.producer_id AS id, t.title AS name
    FROM producer_title t
    LEFT JOIN serial s
      ON s.producer_id = t.producer_id AND s.title = t.title
    WHERE t.producer_id IN (SELECT producer_id FROM manga_producer)
    ORDER BY t.producer_id, s.uses DESC NULLS LAST,
      (t.type <> 'Default'), t.id
  )
  INSERT INTO magazine AS g
    (mal_id, name, name_native, publisher, demographic)
  SELECT n.id, n.name,
    CASE WHEN NOT EXISTS (SELECT 1 FROM anime_producer ap
      WHERE ap.producer_id = n.id) THEN p.name_native END,
    p.publisher, p.demographic
  FROM names n JOIN producer p ON p.mal_id = n.id
  ON CONFLICT (mal_id) DO UPDATE SET
    name_native = COALESCE(g.name_native, excluded.name_native),
    publisher = COALESCE(g.publisher, excluded.publisher),
    demographic = COALESCE(g.demographic, excluded.demographic)
  WHERE (g.name_native IS NULL AND excluded.name_native IS NOT NULL)
    OR (g.publisher IS NULL AND excluded.publisher IS NOT NULL)
    OR (g.demographic IS NULL AND excluded.demographic IS NOT NULL)
  RETURNING (xmax = 0) AS inserted`

/** Aliases only, and only where no company can own them. */
const ALIASES_SQL = `
  INSERT INTO magazine_fact (magazine_id, kind, value, position, source)
  SELECT f.producer_id, f.kind, f.value, f.position, f.source
  FROM producer_fact f JOIN magazine g ON g.mal_id = f.producer_id
  WHERE f.kind = 'alias' AND NOT EXISTS (SELECT 1 FROM anime_producer ap
    WHERE ap.producer_id = f.producer_id)
  ON CONFLICT DO NOTHING`

export interface MagazineCopyCounts {
  inserted: number
  filled: number
  aliases: number
  total: number
}

/** Runs the copy in one transaction and reports what it wrote. */
export const copyMagazines = async (
  pool: Pool
): Promise<MagazineCopyCounts> => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows } = await client.query<{ inserted: boolean }>(MAGAZINES_SQL)
    const aliases = await client.query(ALIASES_SQL)
    const total = await client.query('SELECT count(*)::int AS n FROM magazine')
    await client.query('COMMIT')
    const inserted = rows.filter((row) => row.inserted).length
    return {
      inserted,
      filled: rows.length - inserted,
      aliases: aliases.rowCount ?? 0,
      total: total.rows[0].n,
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

if (import.meta.main) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  const counts = await copyMagazines(pool)
  console.log(
    `magazines: ${counts.inserted} inserted, ${counts.filled} filled, ` +
      `${counts.total} total; aliases: ${counts.aliases} inserted`
  )
  await pool.end()
}
