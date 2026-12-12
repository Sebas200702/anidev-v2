/**
 * React binding for the manga reader session store.
 *
 * @module domains/player/components/MangaReader/use-manga-session
 */
import { getMangaSession } from '@player/services/manga-session'
import type { MangaSessionState } from '@player/services/manga-session'
import { useStore } from 'zustand'

/** Subscribes a component to a slice of the reader session state. */
export const useMangaSession = <T>(
  selector: (state: MangaSessionState) => T
): T => useStore(getMangaSession().store, selector)

/** Imperative reader actions. */
export const getMangaControls = () => getMangaSession().controls
