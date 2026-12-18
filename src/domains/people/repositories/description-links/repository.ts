/**
 * Resolves external catalog links to AniDev entities.
 *
 * @module domains/people/repositories/description-links/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import type { EntityLinkRef, LinkKind, LinkProvider } from '@utils/rich-text'
import { sql, type SQL } from 'drizzle-orm'
import { LINK_SOURCES } from './sources'

/** An entity a link points at. */
export interface LinkTargetRow {
  kind: LinkKind
  provider: LinkProvider
  /** The external id as written in the link. */
  refId: string
  /** AniDev id (MAL id for MAL-sourced rows). */
  id: number
  /** Title or name the canonical slug comes from. */
  name: string
}

interface RawRow extends Record<string, unknown> {
  provider: LinkProvider
  ref_id: string
  id: number | string
  name: string
}

const part = (
  provider: LinkProvider,
  kind: LinkKind,
  ids: (number | string)[]
): SQL | undefined => {
  const source = LINK_SOURCES[kind][provider]
  if (!source || ids.length === 0) return undefined
  const list = sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `
  )
  const joinClause = source.join
    ? sql`JOIN ${source.entity} ON ${source.join}`
    : sql``
  const whereClause = source.where ? sql`AND ${source.where}` : sql``
  return sql`SELECT ${provider}::text AS provider, ${source.ref}::text AS ref_id,
      ${source.id} AS id, ${source.name} AS name
    FROM ${source.from}
    ${joinClause}
    WHERE ${source.ref} IN (${list})
    ${whereClause}`
}

/** Repository of the entities that description links point at. */
export const descriptionLinksRepository = {
  /**
   * Looks the refs up: one statement per entity kind (a `UNION ALL` over the
   * id columns involved), so cost does not grow with the number of links.
   *
   * @param refs - Distinct refs of one description
   * @returns One row per ref that matches an entity; unknown refs are absent
   * @throws {InfraError} On database failure
   */
  async resolveRefs(refs: EntityLinkRef[]): Promise<LinkTargetRow[]> {
    const kinds = [...new Set(refs.map(({ kind }) => kind))]
    return wrapDb(
      '[RESOLVE_DESCRIPTION_LINKS]',
      { count: refs.length },
      async () => {
        const batches = await Promise.all(
          kinds.map(async (kind) => {
            const byProvider = new Map<LinkProvider, (number | string)[]>()
            for (const ref of refs.filter((r) => r.kind === kind)) {
              byProvider.set(ref.provider, [
                ...(byProvider.get(ref.provider) ?? []),
                ref.id,
              ])
            }
            const parts = [...byProvider]
              .map(([provider, ids]) => part(provider, kind, ids))
              .filter((query): query is SQL => query !== undefined)
            if (parts.length === 0) return []
            const { rows } = await db.execute<RawRow>(
              sql.join(parts, sql` UNION ALL `)
            )
            return rows.map(
              (row): LinkTargetRow => ({
                kind,
                provider: row.provider,
                refId: row.ref_id,
                id: Number(row.id),
                name: row.name,
              })
            )
          })
        )
        return batches.flat()
      }
    )
  },
}
