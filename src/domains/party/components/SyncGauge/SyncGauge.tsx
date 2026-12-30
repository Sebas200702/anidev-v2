/**
 * SyncGauge — a tuning dial: centred while this device is on the room's second.
 *
 * @module domains/party/components/SyncGauge/SyncGauge
 */
import { clientText } from '@shared/i18n/translate/client'

export type SyncStatus =
  'connecting' | 'synced' | 'catching' | 'held' | 'reconnecting'

const LOOKS: Record<SyncStatus, { text: string; tone: string }> = {
  connecting: {
    text: 'Going in',
    tone: '[--at:0.08] text-on-surface-subtle',
  },
  synced: { text: 'In sync', tone: '[--at:0.5] text-success' },
  catching: { text: 'Catching up', tone: '[--at:0.28] text-warning' },
  held: { text: 'Paused here', tone: '[--at:0.08] text-on-surface-subtle' },
  reconnecting: { text: 'Reconnecting', tone: '[--at:0.1] text-warning' },
}

export function SyncGauge({ status }: Readonly<{ status: SyncStatus }>) {
  const { text, tone } = LOOKS[status]
  return (
    <output className="font-label inline-flex items-center gap-2.5 text-11 tracking-[0.14em] whitespace-nowrap uppercase">
      <span aria-hidden="true" className={`party-gauge ${tone}`} />
      {clientText(text)}
    </output>
  )
}
