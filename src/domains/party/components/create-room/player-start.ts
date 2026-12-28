/**
 * What the person's player could bring to a new room.
 *
 * @module domains/party/components/create-room/player-start
 */
import { MAX_ENQUEUE_BATCH } from '@party/constants'
import { getRowLabel } from '@player/components/QueueColumn/helpers'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { getPositionAt } from '@player/utils/playback-position'
import { clientText } from '@shared/i18n/translate/client'

export interface PlayerStart {
  items: MediaItem[]
  position: number
}

/** What plays now and everything after it; `null` with an empty player. */
export const readPlayerStart = (): PlayerStart | null => {
  const { queue, playback } = playerStore.getState()
  const items = queue.playOrder
    .slice(Math.max(0, queue.cursor))
    .flatMap((uid) => queue.items[uid] ?? [])
    .slice(0, MAX_ENQUEUE_BATCH)
  if (queue.cursor < 0 || items.length === 0) return null
  return { items, position: getPositionAt(playback, Date.now()) }
}

/** Fills the "Start with your player" row, or hides it. */
export const showPlayerStart = (form: HTMLFormElement): void => {
  const row = form.querySelector<HTMLElement>('[data-start-with]')
  const start = readPlayerStart()
  if (!row) return
  row.hidden = !start
  if (!start) return
  const [current] = start.items
  const waiting = start.items.length - 1
  const find = (name: string) => row.querySelector<HTMLElement>(`[${name}]`)
  const title = find('data-start-title')
  if (title) title.textContent = current.title
  const kind = find('data-start-kind')
  if (kind)
    kind.textContent = clientText('{kind} · From your player', {
      kind: getRowLabel({ ...current, durationSeconds: undefined }),
    })
  const count = find('data-start-count')
  if (count)
    count.textContent =
      waiting > 0
        ? clientText('Your queue of {count} comes along', { count: waiting })
        : clientText('Everyone lands where you are')
  const frame = find('data-start-image')
  if (!frame) return
  frame.hidden = !current.artworkUrl
  if (!current.artworkUrl) return
  const image = new Image(96, 54)
  image.className = 'size-full object-cover'
  image.alt = ''
  image.src = current.artworkUrl
  frame.replaceChildren(image)
}
