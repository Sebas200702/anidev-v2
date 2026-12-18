/**
 * Links to external catalog entities inside descriptions.
 *
 * @module shared/utils/rich-text/link-refs
 * @remarks
 * Descriptions link to AniList, MyAnimeList, Kitsu, ANN, TMDB, TheTVDB,
 * AnimeThemes and AniDB (see {@link module:shared/utils/rich-text/registry}). The container
 * collects the refs of a description, resolves them to AniDev pages in one
 * batch and hands the map to {@link localizeLinks}; unresolved links stay
 * external.
 */
import { SITE_BY_HOST } from './registry'
import type { EntityLinkRef, RichBlock, ResolvedLinks } from './types'

const MAX_ID = 2_147_483_647

/** Stable key of a ref, shared by the resolver and {@link localizeLinks}. */
export const linkRefKey = ({ provider, kind, id }: EntityLinkRef): string =>
  `${provider}:${kind}:${id}`

/**
 * Recognizes an entity URL of a {@link LINK_SITES} site.
 *
 * @param url - Absolute `http(s)` URL
 * @returns The ref, or `undefined` for any other URL
 */
export const parseEntityLinkRef = (url: string): EntityLinkRef | undefined => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
    return undefined
  if (parsed.username !== '' || parsed.password !== '') return undefined
  const site = SITE_BY_HOST.get(parsed.hostname.toLowerCase())
  if (!site) return undefined
  const target = `${parsed.pathname}${parsed.search}`
  for (const { kind, pattern, slug } of site.rules) {
    const captured = pattern.exec(target)?.[1]
    if (captured === undefined) continue
    if (slug)
      return { provider: site.provider, kind, id: captured.toLowerCase() }
    const id = Number(captured)
    if (id >= 1 && id <= MAX_ID) return { provider: site.provider, kind, id }
  }
  return undefined
}

/** Distinct entity refs of the links of `blocks`, in order of appearance. */
export const collectLinkRefs = (blocks: RichBlock[]): EntityLinkRef[] => {
  const refs = new Map<string, EntityLinkRef>()
  for (const block of blocks) {
    for (const node of block.children) {
      if (node.type !== 'link' || node.internal) continue
      const ref = parseEntityLinkRef(node.href)
      if (ref) refs.set(linkRefKey(ref), ref)
    }
  }
  return [...refs.values()]
}

/**
 * Points resolved entity links at their AniDev page.
 *
 * @param block - Parsed paragraph
 * @param resolved - Internal `/path` by {@link linkRefKey}; entries that are
 * not same-site paths are ignored
 * @returns A copy of the block; unresolved links keep their external target
 */
export const localizeLinks = (
  block: RichBlock,
  resolved: ResolvedLinks
): RichBlock => ({
  ...block,
  children: block.children.map((node) => {
    if (node.type !== 'link' || node.internal) return node
    const ref = parseEntityLinkRef(node.href)
    const target = ref ? resolved[linkRefKey(ref)] : undefined
    return target?.startsWith('/') && !target.startsWith('//')
      ? { ...node, href: target, internal: true }
      : node
  }),
})
