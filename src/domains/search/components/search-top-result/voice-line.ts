/**
 * The voice cast line of a character's top result.
 *
 * @module domains/search/components/search-top-result/voice-line
 */
import {
  SEARCH_CARD_VOICE_ACTOR_LIMIT,
  SEARCH_CARD_VOICE_LANGUAGES,
} from '@search/constants'
import type { PreviewOf } from '@search/utils/preview-facts'
import { formatPersonName } from '@utils/person-name'

type Voice = PreviewOf<'characters'>['voiceCast'][number]

/**
 * `CV Mayumi Tanaka · Colleen Schemmel (EN)`: the preview's Japanese voice,
 * then the English one; a person voicing both is named once.
 *
 * @returns `undefined` without a voice in those languages
 */
export const getVoiceLine = (cast: readonly Voice[]): string | undefined => {
  const names = new Map<string, string>()
  for (const language of SEARCH_CARD_VOICE_LANGUAGES) {
    const actor = cast.find((voice) => voice.language === language)
    const name = actor && formatPersonName(actor.name)
    if (!name || names.has(name)) continue
    names.set(name, language === 'Japanese' ? name : `${name} (EN)`)
  }
  const shown = [...names.values()].slice(0, SEARCH_CARD_VOICE_ACTOR_LIMIT)
  return shown.length ? `CV ${shown.join(' · ')}` : undefined
}
