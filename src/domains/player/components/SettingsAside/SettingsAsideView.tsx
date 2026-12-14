/**
 * SettingsAsideView — the settings aside, presentational.
 *
 * @module domains/player/components/SettingsAside/SettingsAsideView
 * @remarks Header with the crumb and the view title, ← back below the root,
 * ✕ close; then the root groups or the open detail view; a footer with the
 * keys (Esc closes, ⌫ goes back) and the shortcuts link.
 */
import { IconArrowLeft, IconKeyboard, IconX } from '@tabler/icons-react'
import type { Ref } from 'react'
import { SettingsRow } from './pieces'
import type { SettingsTree } from './types'

export interface SettingsAsideViewProps {
  tree: SettingsTree
  /** Open detail view id; `undefined` at the root. */
  view?: string
  onOpen: (view: string) => void
  onBack: () => void
  onClose: () => void
  panelRef?: Ref<HTMLElement>
  /** Phone bottom sheet instead of the 360px aside over the video. */
  isSheet?: boolean
}

const GROUP_TITLE =
  'font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase'

export function SettingsAsideView(props: Readonly<SettingsAsideViewProps>) {
  const { tree, view } = props
  const detail = view ? tree.views[view] : undefined
  return (
    <section
      ref={props.panelRef}
      role="dialog"
      aria-label="Settings"
      tabIndex={-1}
      data-settings-aside
      className={`bg-surface-raised pointer-events-auto z-40 flex flex-col overflow-hidden border-border-strong outline-none ${props.isSheet ? 'fixed inset-x-0 bottom-0 max-h-[70dvh] rounded-t-editorial border-t-2' : 'absolute inset-y-0 right-0 w-[360px] max-w-full border-l-2'}`}
    >
      <header className="flex items-center gap-2 border-b border-border p-3">
        {detail ? (
          <button
            type="button"
            aria-label="Back"
            onClick={props.onBack}
            className="focus-visible:outline-focus grid size-8 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
          >
            <IconArrowLeft aria-hidden="true" className="size-[18px]" />
          </button>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className={GROUP_TITLE}>{tree.crumb}</span>
          <h2 className="font-heading truncate text-sm tracking-[0.14em] text-neutral-50 uppercase">
            {detail?.title ?? 'Settings'}
          </h2>
        </div>
        <button
          type="button"
          aria-label="Close settings"
          onClick={props.onClose}
          className="focus-visible:outline-focus grid size-8 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-[18px]" />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3">
        {detail
          ? detail.render()
          : tree.groups.map((group) => (
              <div key={group.title} className="flex flex-col gap-1">
                <h3 className={GROUP_TITLE}>{group.title}</h3>
                {group.rows.map(({ id, ...row }) => (
                  <SettingsRow
                    key={id}
                    {...row}
                    onOpen={() => props.onOpen(id)}
                  />
                ))}
              </div>
            ))}
      </div>
      <footer className="font-label flex items-center gap-3 border-t border-border px-3 py-2 text-[10px] tracking-[0.14em] text-neutral-500 uppercase max-md:hidden">
        <span>Esc close</span>
        {detail ? <span>⌫ back</span> : null}
        {tree.views.shortcuts && view !== 'shortcuts' ? (
          <button
            type="button"
            onClick={() => props.onOpen('shortcuts')}
            className="focus-visible:outline-focus ml-auto flex cursor-pointer items-center gap-1.5 hover:text-neutral-200 focus-visible:outline-2"
          >
            <IconKeyboard aria-hidden="true" className="size-3.5" />
            Shortcuts
          </button>
        ) : null}
      </footer>
    </section>
  )
}
