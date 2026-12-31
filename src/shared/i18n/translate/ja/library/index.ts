/**
 * Japanese texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/ja/library
 */
import { FACTS_JA } from './facts.ja'
import { LABELS_JA } from './labels.ja'
import { MUSIC_LANDING_JA } from './landing.ja'
import { MUSIC_JA } from './music.ja'
import { PEOPLE_JA } from './people.ja'
import { PRODUCER_JA } from './producer.ja'
import { SHOWCASE_CONTROLS_JA } from './showcase-controls.ja'
import { SHOWCASE_SUMMARIES_JA } from './showcase-summaries.ja'

export const LIBRARY_JA: Record<string, string> = {
  ...LABELS_JA,
  ...FACTS_JA,
  ...MUSIC_JA,
  ...MUSIC_LANDING_JA,
  ...PEOPLE_JA,
  ...PRODUCER_JA,
  ...SHOWCASE_SUMMARIES_JA,
  ...SHOWCASE_CONTROLS_JA,
}
