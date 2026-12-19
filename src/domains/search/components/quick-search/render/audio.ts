/**
 * Theme playback for music rows of the quick-search modal.
 *
 * @module domains/search/components/quick-search/render/audio
 * @remarks
 * The modal owns no `Audio`: a row dispatches to the persistent player, so a
 * track keeps playing after the modal closes (and on the next route). The
 * play button mirrors the player state (`aria-pressed`, like the anime page's
 * theme row) through one store subscription started by the first click.
 */
import { playMusic } from '@player/commands'
import { selectTrackStatus } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseMusicId } from '@player/utils/music-item'
import { openMusicPlayer } from '@player/utils/open-music-player'

const SELECTOR = '[data-qs-play]'

let isSubscribed = false

/** Mirrors the player state on every play button in the document. */
export const syncAudioButtons = () => {
  const state = playerStore.getState()
  for (const button of document.querySelectorAll<HTMLButtonElement>(SELECTOR)) {
    const track = selectTrackStatus(
      state,
      parseMusicId(button.dataset.qsPlay ?? '')
    )
    button.setAttribute('aria-pressed', String(track === 'playing'))
    if (track === 'error') button.disabled = true
  }
}

/**
 * Plays the button's `data-qs-play` track, pauses it if it is the one
 * playing, or enqueues it on Shift+click.
 */
export const toggleAudio = (button: HTMLButtonElement, isEnqueue = false) => {
  const audioUrl = button.dataset.qsPlay
  if (!audioUrl) return
  if (!isSubscribed) {
    playerStore.subscribe(syncAudioButtons)
    isSubscribed = true
  }
  const input = {
    audioUrl,
    title: button.dataset.qsTitle || button.getAttribute('aria-label') || '',
    artist: button.dataset.qsArtist,
    artworkUrl: button.dataset.qsCover,
  }
  // Same flow as the song cards: play, then open the song's player page.
  if (isEnqueue) playMusic(input, { isEnqueue })
  else openMusicPlayer(input)
}
