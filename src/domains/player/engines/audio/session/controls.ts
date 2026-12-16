/**
 * Music-only controls the docked surfaces call.
 *
 * @module domains/player/engines/audio/session/controls
 * @remarks
 * Same pattern as `episodeControls`: a stable facade over whichever engine
 * instance loaded the current track, a no-op before it exists. Changes keep
 * the playback position and resolve `false` when they could not be applied.
 */

/** Imperative actions only a music engine has. */
export interface MusicControls {
  setMode(mode: 'audio' | 'video'): Promise<boolean>
  setVersion(version: number): Promise<boolean>
  setResolution(resolution: string): Promise<boolean>
  setNormalize(isEnabled: boolean): void
}

let active: MusicControls | undefined

/** Installs the controls of the engine that loaded the current track. */
export const setMusicControls = (controls: MusicControls | undefined) => {
  active = controls
}

/** `true` while `controls` are the installed ones. */
export const isActiveMusicControls = (controls: MusicControls): boolean =>
  active === controls

/** Stable facade over the live music engine. */
export const musicControls: MusicControls = {
  setMode: async (mode) => (await active?.setMode(mode)) ?? false,
  setVersion: async (version) => (await active?.setVersion(version)) ?? false,
  setResolution: async (resolution) =>
    (await active?.setResolution(resolution)) ?? false,
  setNormalize: (isEnabled) => active?.setNormalize(isEnabled),
}
