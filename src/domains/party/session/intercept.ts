/**
 * In a room, pressing play goes to the room instead of the playback page.
 *
 * @module domains/party/session/intercept
 * @remarks
 * Hooks the client router before it asks for the page: the server hears what
 * was opened while the room's page loads, and the playback page is never
 * requested nor painted, so there is never a second player. It runs on every
 * page, so what only a room needs loads on demand.
 */
import { parsePlayerPage } from '@party/utils/parse-player-page'
import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client'
import { readRememberedRoom } from './memory'
import type { OpenedPage } from './open-page'

type Open = (code: string, path: string) => Promise<OpenedPage>

const openLazily: Open = async (code, path) => {
  const { openPage } = await import('./open-page')
  return openPage(code, path)
}

/** Listens on `target`; returns how to stop. */
export const interceptPlayback = (
  open: Open = openLazily,
  target: Pick<Document, 'addEventListener' | 'removeEventListener'> = document
): (() => void) => {
  let isStaying = false

  /** Ends the navigation without touching the page. */
  const stay = (event: TransitionBeforePreparationEvent) => {
    isStaying = true
    event.newDocument = document.implementation.createHTMLDocument(
      document.title
    )
  }

  const onBeforePreparation = (raw: Event) => {
    const event = raw as TransitionBeforePreparationEvent
    isStaying = false
    const code = readRememberedRoom()
    if (!code || event.formData || !parsePlayerPage(event.to.pathname)) return
    const { from, to: wanted, loader: load } = event
    const room = new URL(`/party/${code}`, wanted)
    const isHere = from.pathname === room.pathname
    event.to = room
    if (event.navigationType === 'traverse') {
      // Going back is not choosing: the room stays on what it is on.
      history.replaceState(history.state, '', room.href)
      if (isHere)
        event.loader = () => {
          stay(event)
          return Promise.resolve()
        }
      return
    }
    event.loader = async () => {
      const opening = open(code, wanted.pathname)
      if (!isHere) await load()
      const opened = await opening
      if (opened === 'page') {
        event.to = wanted
        await load()
      } else if (opened === 'stay') {
        event.to = from
        stay(event)
      } else if (isHere) stay(event)
    }
  }

  const onBeforeSwap = (event: Event) => {
    if (!isStaying) return
    isStaying = false
    ;(event as TransitionBeforeSwapEvent).swap = () => {}
  }

  target.addEventListener('astro:before-preparation', onBeforePreparation)
  target.addEventListener('astro:before-swap', onBeforeSwap)
  return () => {
    target.removeEventListener('astro:before-preparation', onBeforePreparation)
    target.removeEventListener('astro:before-swap', onBeforeSwap)
  }
}
