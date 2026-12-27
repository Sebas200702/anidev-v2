import { sql, type SQL } from 'drizzle-orm'

/**
 * False for a magazine credit that contradicts the manga's serialization: it
 * carries that title, but the magazine is named otherwise and another credited
 * magazine owns the name. Such a credit is a company title on a shared number.
 */
export const agreesWithSerializationSql = (): SQL => sql`NOT EXISTS (
  SELECT 1 FROM manga w
  JOIN manga_producer rival ON rival.manga_id = w.mal_id
    AND rival.producer_id <> manga_producer.producer_id
  JOIN magazine owner ON owner.mal_id = rival.producer_id
    AND owner.name = w.serialization
  JOIN magazine self ON self.mal_id = manga_producer.producer_id
    AND self.name <> w.serialization
  JOIN producer_title claimed ON claimed.producer_id = self.mal_id
    AND claimed.title = w.serialization
  WHERE w.mal_id = manga_producer.manga_id)`
