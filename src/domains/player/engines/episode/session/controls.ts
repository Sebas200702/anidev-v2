/**
 * Episode-only controls the docked surfaces call.
 *
 * @module domains/player/engines/episode/session/controls
 * @remarks
 * Same pattern as the shell's `playbackControls`: a stable facade over
 * whichever engine instance is alive, a no-op before it exists.
 */
import type { QualityChoice } from '@player/engines/episode/quality'

/** Imperative actions only an episode engine has. */
export interface EpisodeControls {
  selectLanguage(key: string): void
  /** Manual server pick from the settings menu. */
  selectServer(id: string): void
  selectQuality(choice: QualityChoice): void
  /** Language of the soft subtitle track to show, `null` for none. */
  selectSubtitle(language: string | null): void
  setRate(rate: number): void
  /** Seeks back to 0 and drops the resume prompt. */
  restartFromStart(): void
  dismissResume(): void
  /** Enters or leaves native picture in picture. */
  togglePip(): void
}

let active: EpisodeControls | undefined

/** Installs (or clears) the controls of the live engine. */
export const setEpisodeControls = (controls: EpisodeControls | undefined) => {
  active = controls
}

/** Stable facade over the live episode engine. */
export const episodeControls: EpisodeControls = {
  selectLanguage: (key) => active?.selectLanguage(key),
  selectServer: (id) => active?.selectServer(id),
  selectQuality: (choice) => active?.selectQuality(choice),
  selectSubtitle: (language) => active?.selectSubtitle(language),
  setRate: (rate) => active?.setRate(rate),
  restartFromStart: () => active?.restartFromStart(),
  dismissResume: () => active?.dismissResume(),
  togglePip: () => active?.togglePip(),
}
