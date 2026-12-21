/**
 * Picks the HLS audio rendition that matches a source's audio language.
 *
 * @module domains/player/engines/episode/languages/audio-rendition
 * @remarks
 * hls.js plays the manifest `DEFAULT=YES` rendition, which on some servers is
 * the Japanese one even for a dub. The source says which language it carries
 * (`audioLanguage`); this matches it against the renditions' `LANGUAGE`
 * (falling back to `NAME`). Nothing matching means: keep the default.
 */

/** The rendition members the matcher reads (hls.js `MediaPlaylist`). */
export interface AudioRendition {
  lang?: string
  name?: string
  default?: boolean
}

const ISO_639_2: Record<string, string> = {
  eng: 'en',
  jpn: 'ja',
  spa: 'es',
  por: 'pt',
  fre: 'fr',
  fra: 'fr',
  ger: 'de',
  deu: 'de',
  ita: 'it',
  rus: 'ru',
  kor: 'ko',
  zho: 'zh',
  chi: 'zh',
  ara: 'ar',
  hin: 'hi',
}

const NAMES: Record<string, string> = {
  english: 'en',
  japanese: 'ja',
  spanish: 'es',
  portuguese: 'pt',
  french: 'fr',
  german: 'de',
  italian: 'it',
  russian: 'ru',
  korean: 'ko',
  chinese: 'zh',
  arabic: 'ar',
  hindi: 'hi',
}

const COMMENTARY = /commentary|description/i

const parseTag = (tag: string): { base: string; region?: string } => {
  const [rawBase = '', region] = tag.trim().toLowerCase().split(/[-_]/)
  return { base: ISO_639_2[rawBase] ?? rawBase, region }
}

const languageOf = (rendition: AudioRendition) => {
  if (rendition.lang?.trim()) return parseTag(rendition.lang)
  const name = rendition.name?.toLowerCase() ?? ''
  const word = Object.keys(NAMES).find((candidate) => name.includes(candidate))
  if (!word) return { base: '' }
  return {
    base: NAMES[word] as string,
    region: /latin|419/.test(name) ? '419' : undefined,
  }
}

/**
 * Index of the rendition to play for `wanted`, or -1 to keep hls.js' choice.
 *
 * @param renditions - Audio renditions of the manifest, in manifest order
 * @param wanted - BCP 47 / ISO 639 tag of the source's audio (`en`, `es-419`)
 */
export const pickAudioRendition = (
  renditions: readonly AudioRendition[],
  wanted: string | undefined
): number => {
  if (!wanted?.trim() || renditions.length < 2) return -1
  const target = parseTag(wanted)
  let best = -1
  let bestScore = -1
  renditions.forEach((rendition, index) => {
    const found = languageOf(rendition)
    if (found.base !== target.base) return
    const score =
      (COMMENTARY.test(rendition.name ?? '') ? 0 : 4) +
      (found.region === target.region ? 2 : 0) +
      (rendition.default ? 1 : 0)
    if (score > bestScore) {
      best = index
      bestScore = score
    }
  })
  return best
}
