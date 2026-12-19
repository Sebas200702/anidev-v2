/**
 * Validation of the `/og/**` path.
 *
 * @module domains/seo/utils/og-image/params
 */
import { z } from 'zod'
import { OG_SECTIONS, OG_TAB_LABELS } from '@seo/constants/og-image'
import type { OgSection } from '@seo/constants/og-image'

const MAX_ID = 2_147_483_647
const ID_PATTERN = /^[1-9]\d{0,9}$/
const PNG_SUFFIX = '.png'

/** A parsed `/og/**` request. */
export type OgImageTarget =
  | { kind: 'default' }
  | { kind: 'entity'; section: OgSection; id: number; tab: string | undefined }

const targetSchema = z
  .object({
    section: z.enum(OG_SECTIONS),
    id: z
      .string()
      .regex(ID_PATTERN)
      .transform(Number)
      .refine((id) => id <= MAX_ID),
    tab: z.string().optional(),
  })
  .refine(
    ({ section, tab }) =>
      tab === undefined ||
      tab === 'overview' ||
      Object.hasOwn(OG_TAB_LABELS[section], tab)
  )
  .transform(
    ({ section, id, tab }): OgImageTarget => ({
      kind: 'entity',
      section,
      id,
      tab: tab === 'overview' ? undefined : tab,
    })
  )

/**
 * Parses the catch-all path of `GET /og/*`.
 *
 * @param path - Path after `/og/`, e.g. `anime/1/characters.png`
 * @returns The target, or `null` for anything that is not a known card
 * @example
 * ```typescript
 * parseOgImagePath('anime/1.png') // { kind: 'entity', section: 'anime', id: 1 }
 * parseOgImagePath('default.png') // { kind: 'default' }
 * ```
 */
export const parseOgImagePath = (path: string): OgImageTarget | null => {
  if (!path.endsWith(PNG_SUFFIX)) return null
  const stem = path.slice(0, -PNG_SUFFIX.length)
  if (stem === 'default') return { kind: 'default' }
  const segments = stem.split('/')
  if (segments.length < 2 || segments.length > 3) return null
  const [section, id, tab] = segments
  const parsed = targetSchema.safeParse({ section, id, tab })
  return parsed.success ? parsed.data : null
}
