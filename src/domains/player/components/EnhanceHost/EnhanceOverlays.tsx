/**
 * EnhanceOverlays — the optional performance readout and the frame-drop
 * notice, drawn over the video.
 *
 * @module domains/player/components/EnhanceHost/EnhanceOverlays
 * @remarks
 * Presentational. No status badge: the readout is a quiet mono block the
 * viewer asked for, and the notice is a dismissible card in plain words.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EnhanceNotice, EnhanceStats } from '@player/services/enhance'
import { IconX } from '@tabler/icons-react'
import { EnhanceReadout } from './EnhanceReadout'

/** Props of {@link EnhanceOverlays}. */
export interface EnhanceOverlaysProps {
  /** Live figures; `null` hides the readout. */
  stats: EnhanceStats | null
  notice: EnhanceNotice
  onTurnOff: () => void
  onDismiss: () => void
}

const NOTICE_COPY: Record<Exclude<EnhanceNotice, null>, string> = {
  slow: 'Your device is struggling with enhancement. If the video stutters, try a lighter preset or turn it off.',
  'auto-disabled':
    'We turned enhancement off because the video was dropping frames. You can turn it back on anytime.',
  failed: "We couldn't turn on enhancement. Video is still unprocessed.",
}

const BUTTON =
  'font-label focus-visible:outline-focus rounded-editorial pointer-events-auto h-8 cursor-pointer border-2 border-neutral-50 px-3 text-11 tracking-[0.16em] text-neutral-50 uppercase hover:bg-veil/10 focus-visible:outline-2 focus-visible:outline-offset-2'

/** Readout and notice, stacked at the top left of the media. */
export function EnhanceOverlays(props: Readonly<EnhanceOverlaysProps>) {
  const { stats, notice } = props
  if (!stats && !notice) return null
  return (
    <div className="pointer-events-none absolute top-3 left-3 z-30 flex max-w-[min(22rem,calc(100%-1.5rem))] flex-col items-start gap-2">
      {stats ? <EnhanceReadout stats={stats} /> : null}
      {notice ? (
        <output
          data-enhance-notice
          className="bg-surface-overlay rounded-editorial pointer-events-auto flex flex-col gap-3 border-2 border-neutral-500 p-3"
        >
          <div className="flex items-start gap-3">
            <p className="text-sm text-neutral-100">
              {clientText(NOTICE_COPY[notice])}
            </p>
            <button
              type="button"
              aria-label={clientText('Dismiss notice')}
              onClick={props.onDismiss}
              className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
            >
              <IconX aria-hidden="true" className="size-4" />
            </button>
          </div>
          {notice === 'slow' ? (
            <button type="button" onClick={props.onTurnOff} className={BUTTON}>
              {clientText('Turn off enhancement')}
            </button>
          ) : null}
        </output>
      ) : null}
    </div>
  )
}
