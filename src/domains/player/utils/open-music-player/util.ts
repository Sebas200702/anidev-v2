/**
 * The card-click flow shared by every music card: play, then open the page.
 *
 * @module domains/player/utils/open-music-player/util
 * @remarks
 * Plays the song through the normal command path (inside the user's click, so
 * audio may start; with a question about the queue first, after the answer)
 * and navigates to `/music/<id>/<slug>` with the Astro router. The
 * persistent shell keeps the audio element alive across the swap and the new
 * page's dock finds its item current, so it only docks. Until that page
 * arrives a dock handoff keeps the mini-player from flashing in between
 * (`@player/utils/dock-handoff`). Already on that page:
 * no navigation (pressing the card of the playing song toggles it instead).
 */
import { playMusic } from '@player/commands/play-music'
import { beginDockHandoff } from '@player/utils/dock-handoff'
import { playbackControls } from '@player/services/coordinator'
import { previewSlot } from '@player/services/preview'
import { isInRoom } from '@player/services/room-state'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  getMusicRoute,
  type MusicItemInput,
  parseMusicId,
} from '@player/utils/music-item'

/**
 * Default navigation, loaded on demand: Astro's client router only resolves in
 * the browser bundle, so importing it eagerly would break every module (and
 * unit test) that merely imports this helper.
 */
let loader: Promise<typeof import('@player/components/MobileBar/go-to-route')>

const goToRouteLazily = async (route: string) => {
  loader ??= import('@player/components/MobileBar/go-to-route')
  return (await loader).goToRoute(route)
}

/** Collaborators of {@link openMusicPlayer}; defaults use the browser. */
export interface OpenMusicPlayerDeps {
  navigate?: (route: string) => unknown
  getPathname?: () => string
}

/**
 * Plays the song behind `input.audioUrl` and opens its player page.
 *
 * @returns `false` when the URL is not a track audio URL
 */
export const openMusicPlayer = (
  input: MusicItemInput,
  deps: OpenMusicPlayerDeps = {}
): boolean => {
  const musicId = parseMusicId(input.audioUrl)
  if (musicId === undefined) return false
  const route = getMusicRoute(musicId, input.title)
  // In a room, whoever drives it takes this from here and puts the song on.
  if (isInRoom()) {
    void (deps.navigate ?? goToRouteLazily)(route)
    return true
  }
  const pathname = (deps.getPathname ?? (() => window.location.pathname))()
  // Any slug of the song's page counts (a stale slug 301s to the same page).
  const isOnPage = new RegExp(`^/music/${musicId}(?:/|$)`).test(pathname)
  const state = playerStore.getState()
  const current = selectCurrentItem(state)
  const isCurrent =
    current?.kind === 'music' && current.payload.musicId === musicId
  const open = () => {
    if (!isOnPage) void (deps.navigate ?? goToRouteLazily)(route)
  }
  if (isCurrent && !isOnPage) {
    // Same song as the mini-player: keep it, just bring it to the big player.
    previewSlot.dismiss()
    if (state.playback.status !== 'playing') playbackControls.play()
    open()
    return true
  }
  return playMusic(input, {
    // The page opens once the song starts: leaving first would drop the
    // question about the queue.
    around: (start) => {
      // Before playing: the store change must not show the mini-player for
      // the instant the player page takes to arrive.
      if (!isOnPage) beginDockHandoff()
      start()
      open()
    },
  })
}
