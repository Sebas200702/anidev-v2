/**
 * @module domains/music/components/music-page/script
 * @remarks Client controller of the song page. It owns no audio: every action
 * goes to the persistent player through its commands (play, queue, choose a
 * version, play a row). What the page shows of the player's state is in
 * {@link bindMirror}; like and playlists have their own modules.
 */
import { dispatch, playMusic } from '@player/commands'
import { musicControls } from '@player/engines/audio/session/controls'
import { playbackControls } from '@player/services/coordinator/controls'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseDockItem } from '@player/utils/dock-item'
import { bindLike } from './like'
import { bindMirror } from './mirror'
import { bindPlaylistMenu } from './playlist-menu'
import { MUSIC_PAGE_MESSAGES, PAGE_SELECTOR } from './constants'
import { buildPlayItem, isMusicItem, type PlayChoice } from './helpers'

const bindPage = (root: HTMLElement): (() => void) => {
  const item = parseDockItem(root.dataset.item)
  if (!isMusicItem(item)) return () => {}
  const pageId = item.resourceId
  const note = root.querySelector<HTMLElement>('[data-music-note]')
  const say = (message: string) => {
    if (note) note.textContent = message
  }

  const playChoice = async (choice: PlayChoice) => {
    const current = selectCurrentItem(playerStore.getState())
    if (current?.resourceId !== pageId)
      return dispatch({ type: 'playNow', item: buildPlayItem(item, choice) })
    await musicControls.setVersion(choice.version)
    if (choice.mode === 'video')
      await musicControls.setResolution(choice.resolution)
    await musicControls.setMode(choice.mode)
  }

  const onClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return
    const target = event.target
    if (target.closest('[data-music-play]')) {
      const current = selectCurrentItem(playerStore.getState())
      if (current?.resourceId === pageId) return playbackControls.toggle()
      return dispatch({ type: 'playNow', item: buildPlayItem(item) })
    }
    if (target.closest('[data-music-enqueue]')) {
      dispatch({ type: 'enqueue', item: buildPlayItem(item) })
      return say(MUSIC_PAGE_MESSAGES.queued)
    }
    const version = target.closest<HTMLElement>('[data-music-version]')
    if (version)
      return void playChoice({
        mode: version.dataset.musicMode === 'video' ? 'video' : 'audio',
        version: Number(version.dataset.musicVersion),
        resolution: version.dataset.musicResolution ?? '',
      })
    const row = target.closest<HTMLElement>(
      '[data-music-row-play],[data-music-row-enqueue]'
    )
    if (row) {
      const id = row.dataset.musicRowPlay ?? row.dataset.musicRowEnqueue
      playMusic(
        {
          audioUrl: `/media/music/${id}/audio`,
          title: row.dataset.title ?? '',
          artist: row.dataset.artist,
          artworkUrl: row.dataset.cover,
        },
        { isEnqueue: row.dataset.musicRowEnqueue !== undefined }
      )
    }
  }

  root.addEventListener('click', onClick)
  const disposers = [
    bindMirror(root, pageId),
    bindLike(root, say),
    bindPlaylistMenu(root, say),
  ]
  return () => {
    root.removeEventListener('click', onClick)
    for (const dispose of disposers) dispose()
  }
}

/**
 * Wires the song page currently in the DOM.
 *
 * @returns A disposer; call it before initialising again on `astro:page-load`
 */
export const initMusicPage = (): (() => void) => {
  const root = document.querySelector<HTMLElement>(PAGE_SELECTOR)
  return root ? bindPage(root) : () => {}
}
