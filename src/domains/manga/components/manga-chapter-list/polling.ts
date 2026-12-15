/**
 * Polling controller of the chapter list: poll, update the loader, retry.
 *
 * @module domains/manga/components/manga-chapter-list/polling
 * @remarks
 * `hydrate` resolves `true` while another poll is worthwhile (still pending,
 * nothing yet, or a failed fetch). After `maxPolls` with no rows the loader
 * gives up and offers "Try again", which restarts the count.
 */
import { applyPhase, hasRows } from './loader'
import { phaseFor } from './loader-state'

export interface PollingOptions {
  intervalMs: number
  maxPolls: number
}

/** Starts polling `root`; returns a function that restarts from zero. */
export const startPolling = (
  root: HTMLElement,
  hydrate: (root: HTMLElement) => Promise<boolean>,
  { intervalMs, maxPolls }: PollingOptions
): (() => void) => {
  let polls = 0
  let run = 0
  const tick = async (id: number): Promise<void> => {
    if (!root.isConnected || id !== run) return
    polls += 1
    const more = await hydrate(root)
    if (id !== run) return
    const phase = phaseFor({ polls, maxPolls, hasChapters: hasRows(root) })
    applyPhase(root, phase)
    if (more && polls < maxPolls) setTimeout(() => void tick(id), intervalMs)
  }
  const restart = (): void => {
    polls = 0
    run += 1
    applyPhase(root, 'searching')
    const id = run
    setTimeout(() => void tick(id), intervalMs)
  }
  root.querySelector('[data-manga-retry]')?.addEventListener('click', restart)
  restart()
  return restart
}
