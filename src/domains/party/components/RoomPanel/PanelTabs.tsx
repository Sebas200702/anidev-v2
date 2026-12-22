/**
 * PanelTabs — switches between the queue, the people and the chat.
 *
 * @module domains/party/components/RoomPanel/PanelTabs
 */
import { IconMessage, IconPlaylist, IconUsers } from '@tabler/icons-react'
import type { KeyboardEvent } from 'react'

export type PanelTab = 'queue' | 'people' | 'chat'

const TABS = [
  { id: 'queue', label: 'Queue', Icon: IconPlaylist },
  { id: 'people', label: 'People', Icon: IconUsers },
  { id: 'chat', label: 'Chat', Icon: IconMessage },
] as const

export interface PanelTabsProps {
  current: PanelTab
  counts: Partial<Record<PanelTab, number>>
  onChange: (tab: PanelTab) => void
}

export function PanelTabs({
  current,
  counts,
  onChange,
}: Readonly<PanelTabsProps>) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = TABS.findIndex(({ id }) => id === current)
    const next = (index + step + TABS.length) % TABS.length
    onChange(TABS[next].id)
    const buttons = event.currentTarget.querySelectorAll('button')
    buttons[next]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label="Room"
      onKeyDown={onKeyDown}
      className="border-border grid shrink-0 grid-cols-3 border-b"
    >
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`party-tab-${id}`}
          aria-selected={id === current}
          aria-controls="party-tab-panel"
          tabIndex={id === current ? 0 : -1}
          onClick={() => onChange(id)}
          className="focus-visible:outline-focus font-label text-on-surface-muted hover:text-on-surface aria-selected:text-editorial-ink aria-selected:border-brand-500 -mb-px flex h-12 cursor-pointer items-center justify-center gap-1.5 border-b-2 border-transparent text-xs font-bold tracking-[0.06em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
          {counts[id] ? (
            <span
              className={
                id === 'chat'
                  ? 'bg-editorial-accent text-on-brand grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-10'
                  : 'font-normal'
              }
            >
              {counts[id]}
              {id === 'chat' ? <span className="sr-only"> unread</span> : null}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
