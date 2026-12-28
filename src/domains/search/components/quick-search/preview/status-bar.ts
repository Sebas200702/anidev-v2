/**
 * Publishing / finished / hiatus bar of the magazine preview.
 *
 * @module domains/search/components/quick-search/preview/status-bar
 */
import { qsText } from '@search/components/quick-search/text'
import { labelOf } from '@shared/i18n/messages'
import { make } from '@search/components/quick-search/dom'
import { QUICK_SEARCH_PREVIEW_STATUS_SEGMENTS } from './constants'
import type { PreviewOf } from '@search/utils/preview-facts'

/** Proportional bar of the serialized manga by status, with its legend. */
export const makeStatusBar = (preview: PreviewOf<'magazines'>) => {
  const block = make('div', 'flex shrink-0 flex-col gap-1.5')
  const bar = make(
    'div',
    'border-border-strong rounded-editorial flex h-2 overflow-hidden border'
  )
  const legend = make(
    'div',
    'font-label text-on-surface-muted flex justify-between gap-2 text-10 tracking-[0.1em] uppercase'
  )
  for (const [key, color, label] of QUICK_SEARCH_PREVIEW_STATUS_SEGMENTS) {
    const count = preview[key]
    if (count <= 0) continue
    const segment = make('span', `min-w-1 ${color}`)
    segment.style.flexGrow = String(count)
    bar.append(segment)
    legend.append(
      make('span', 'whitespace-nowrap', `${count} ${labelOf(qsText(), label)}`)
    )
  }
  block.append(bar, legend)
  return block
}
