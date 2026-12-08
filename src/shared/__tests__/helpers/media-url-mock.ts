/**
 * Test helper: deterministic fake for `@media/mappers/media-url`.
 *
 * @module shared/__tests__/helpers/media-url-mock
 * @remarks
 * Builds `https://cdn.test/<entity>/<entity_id>` so mapper/service tests can assert image URLs
 * without the real proxy config. Load lazily from a hoisted `vi.mock` factory:
 *
 * ```ts
 * vi.mock('@media/mappers/media-url', () =>
 *   import('@shared/__tests__/helpers/media-url-mock').then((m) => m.mediaUrlModule())
 * )
 * ```
 *
 * Not a test file (no `.test` suffix).
 */

/** Fake `buildMediaUrl`: `https://cdn.test/<entity>/<entity_id>`. */
export const buildCdnTestUrl = ({
  entity,
  entity_id,
}: {
  entity: string
  entity_id: number
}) => `https://cdn.test/${entity}/${entity_id}`

/** Builds a `@media/mappers/media-url` module fake around {@link buildCdnTestUrl}. */
export const mediaUrlModule = () => ({ buildMediaUrl: buildCdnTestUrl })
