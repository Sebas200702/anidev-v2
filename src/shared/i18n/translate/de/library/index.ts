/**
 * German texts of the `library` area: artist, song, character, staff, studio
 * and magazine pages.
 *
 * @module shared/i18n/translate/de/library
 */
import { FACTS_DE } from './facts.de'
import { LABELS_DE } from './labels.de'
import { MUSIC_LANDING_DE } from './landing.de'
import { MUSIC_DE } from './music.de'
import { PEOPLE_DE } from './people.de'
import { PRODUCER_DE } from './producer.de'
import { SHOWCASE_CONTROLS_DE } from './showcase-controls.de'
import { SHOWCASE_SUMMARIES_DE } from './showcase-summaries.de'

export const LIBRARY_DE: Record<string, string> = {
  ...LABELS_DE,
  ...FACTS_DE,
  ...MUSIC_DE,
  ...MUSIC_LANDING_DE,
  ...PEOPLE_DE,
  ...PRODUCER_DE,
  ...SHOWCASE_SUMMARIES_DE,
  ...SHOWCASE_CONTROLS_DE,
}
