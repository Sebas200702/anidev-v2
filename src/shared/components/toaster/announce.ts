/**
 * Says each new toast once; errors interrupt.
 *
 * @module shared/components/toaster/announce
 */
import type { ToastEntry } from './types'

let announced = 0

export const announceToasts = (
  host: HTMLElement,
  entries: readonly ToastEntry[]
) => {
  for (const entry of entries) {
    if (entry.revision <= announced) continue
    announced = entry.revision
    const tone = entry.kind === 'error' ? 'assertive' : 'polite'
    const region = host.querySelector(`[data-toaster-${tone}]`)
    if (!region) continue
    region.textContent = [entry.title, entry.detail].filter(Boolean).join('. ')
  }
}
