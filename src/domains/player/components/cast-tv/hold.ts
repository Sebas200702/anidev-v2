/**
 * Holds the TV on its loading screen while the sender opens another source,
 * so the old audio does not play on in the meantime.
 *
 * @module domains/player/components/cast-tv/hold
 */
interface HeldPlayer {
  play(): void
  pause(): void
  getPlayerState(): string
}

/** A sender that went away must not leave the TV loading for good. */
const LIMIT_MS = 120_000

export const createHold = (player: HeldPlayer) => {
  let isHeld = false
  let shouldResume = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const release = () => {
    clearTimeout(timer)
    const isResumed = isHeld && shouldResume
    isHeld = false
    shouldResume = false
    if (isResumed) player.play()
  }
  return {
    get isHeld() {
      return isHeld
    },
    set(isOn: boolean) {
      if (!isOn) return release()
      shouldResume ||= player.getPlayerState() === 'PLAYING'
      isHeld = true
      player.pause()
      clearTimeout(timer)
      timer = setTimeout(release, LIMIT_MS)
    },
    /** New media arrived: it decides how it starts. */
    loaded() {
      shouldResume = false
      release()
    },
  }
}
