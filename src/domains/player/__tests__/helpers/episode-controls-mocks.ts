/**
 * Registers the module mocks shared by the episode controls tests. Load it
 * with `await vi.hoisted(() => import(...))` so the mocks exist before the
 * code under test is imported.
 *
 * @module domains/player/__tests__/helpers/episode-controls-mocks
 */
import { vi } from 'vitest'

/** Spies behind the mocked collaborators of the episode controls. */
export const m = {
  applyQuality: vi.fn(),
  finishOpen: vi.fn(),
  candidatesOf: vi.fn(),
  serversOf: vi.fn(),
  subtitlesOf: vi.fn(),
  switchSource: vi.fn(),
  pickLanguage: vi.fn(),
  rememberLanguage: vi.fn(),
  syncSubtitleTracks: vi.fn(),
}

vi.mock('@player/engines/episode/after-load', () => ({
  applyQuality: m.applyQuality,
}))
vi.mock('@player/engines/episode/finish-open', () => ({
  finishOpen: m.finishOpen,
}))
vi.mock('@player/engines/episode/selection', () => ({
  candidatesOf: m.candidatesOf,
  serversOf: m.serversOf,
  subtitlesOf: m.subtitlesOf,
}))
vi.mock('@player/engines/episode/switch', () => ({
  createSourceSwitch: () => m.switchSource,
  pickLanguage: m.pickLanguage,
  rememberLanguage: m.rememberLanguage,
}))
vi.mock('@player/engines/episode/video', () => ({
  syncSubtitleTracks: m.syncSubtitleTracks,
}))
