/**
 * Toasts of the settings: what was saved, what was not and the way back.
 *
 * @module domains/settings/utils/change-toast/util
 */
import { clientText } from '@shared/i18n/translate/client'
import { dismissToast, toast } from '@components/toaster'
import type { Change } from './types'

/** Changes closer than this are one burst, undone together. */
const BURST_MS = 2000

interface Burst {
  title: string
  at: number
  undo?: () => unknown
}

const bursts = new Map<string, Burst>()

/** Tells a kept change; `undo` goes back to before the burst it belongs to. */
export const toastChange = ({ id, title, detail, undo }: Change): void => {
  const open = bursts.get(id)
  const isSameBurst = open?.title === title && Date.now() - open.at < BURST_MS
  const kept = isSameBurst ? open.undo : undo
  bursts.set(id, { title, at: Date.now(), undo: kept })
  const run = () => {
    bursts.delete(id)
    return kept?.()
  }
  toast({
    id,
    kind: 'success',
    title,
    detail,
    ...(kept && { action: { label: clientText('Undo'), run } }),
  })
}

/** Closes the toasts that claim something was saved. */
export const dismissChangeToasts = (): void => {
  for (const id of bursts.keys()) dismissToast(id)
  bursts.clear()
}

/** Tells what did not work; with `retry`, offers to try again. */
export const toastFailure = (
  id: string,
  title: string,
  { detail, retry }: { detail?: string; retry?: () => unknown } = {}
): void => {
  toast({
    id,
    kind: 'error',
    title,
    detail,
    ...(retry && { action: { label: clientText('Retry'), run: retry } }),
  })
}
