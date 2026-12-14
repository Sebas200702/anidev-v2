/**
 * SettingsAsideView — the settings aside, presentational.
 *
 * @module domains/player/components/SettingsAside/SettingsAsideView
 * @remarks A 420px aside over the frame (a bottom sheet on phones). The
 * header carries a gear tile (or ← back below the root), the crumb as a
 * brand kicker, the view title and ✕; the root groups sit in bordered
 * cards under brand kickers; the footer shows the keys as chips (Esc
 * closes, ⌫ goes back) and the shortcuts link. It stays under the sticky
 * header (z-20) and over the docked video (z-10), on a scrim that dims and
 * slightly blurs the picture; a press on the scrim closes it. It slides in
 * from the right (a sheet rises on phones) and each level slides in from
 * the side it came from. While closing it is inert and drops
 * `data-settings-aside`, so it already reads as closed.
 */
import {
  IconArrowLeft,
  IconKeyboard,
  IconSettings,
  IconX,
} from '@tabler/icons-react'
import type { Ref } from 'react'
import { GroupKicker } from './GroupKicker'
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
  /** Phone bottom sheet instead of the aside over the video. */
  isSheet?: boolean
  /** Running its way out: inert, animating backwards. */
  isClosing?: boolean
  /** Which side a new level slides in from. */
  direction?: 'forward' | 'back'
  /** Fullscreen: the aside ends above the control bar at the bottom. */
  isOverBar?: boolean
}

const SQUARE =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial border border-border-strong text-neutral-200 transition-colors hover:border-neutral-50 hover:text-neutral-50 focus-visible:outline-2'

function Key({ children }: Readonly<{ children: string }>) {
  return (
    <kbd className="font-label grid h-5 min-w-5 place-items-center rounded-editorial border border-neutral-600 bg-surface px-1 text-[10px] text-neutral-200 not-italic">
      {children}
    </kbd>
  )
}

export function SettingsAsideView(props: Readonly<SettingsAsideViewProps>) {
  const { tree, view } = props
  const detail = view ? tree.views[view] : undefined
  const { isSheet, isClosing } = props
  const motion = isSheet
    ? isClosing
      ? 'animate-sheet-out'
      : 'animate-sheet-in'
    : isClosing
      ? 'animate-aside-out'
      : 'animate-aside-in'
  return (
    <>
      <div
        aria-hidden="true"
        data-settings-scrim
        className={`pointer-events-auto bg-black/35 backdrop-blur-[3px] ${isSheet ? 'fixed inset-0 z-40' : 'absolute inset-0 z-20'} ${isClosing ? 'animate-scrim-out pointer-events-none' : 'animate-scrim-in'}`}
      />
      <section
        ref={props.panelRef}
        role="dialog"
        aria-label="Settings"
        tabIndex={-1}
        data-settings-aside={isClosing ? undefined : true}
        data-settings-closing={isClosing ? true : undefined}
        inert={isClosing}
        className={`bg-surface-raised pointer-events-auto flex flex-col overflow-hidden border-border-strong shadow-2xl outline-none ${motion} ${isSheet ? 'fixed inset-x-0 bottom-0 z-40 max-h-[72dvh] rounded-t-editorial border-t' : `absolute top-0 right-0 z-20 w-[420px] max-w-[88%] border-l ${props.isOverBar ? 'bottom-28 border-b' : 'bottom-0'}`}`}
      >
        <header className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          {detail ? (
            <button
              type="button"
              aria-label="Back"
              onClick={props.onBack}
              className={SQUARE}
            >
              <IconArrowLeft aria-hidden="true" className="size-5" />
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="border-brand-300 bg-brand-950 text-brand-300 grid size-9 shrink-0 place-items-center rounded-editorial border"
            >
              <IconSettings className="size-5" strokeWidth={1.75} />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-label text-brand-300 truncate text-[10px] tracking-[0.2em] uppercase">
              {tree.crumb}
            </span>
            <h2 className="font-heading truncate text-base font-bold tracking-[0.06em] text-neutral-50 uppercase">
              {detail?.title ?? 'Settings'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close settings"
            onClick={props.onClose}
            className={SQUARE}
          >
            <IconX aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div
          key={view ?? 'root'}
          className={`flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 ${props.isSheet ? 'overscroll-contain' : ''} ${props.direction === 'back' ? 'animate-view-back' : 'animate-view-forward'}`}
        >
          {detail
            ? detail.render()
            : tree.groups.map((group) => (
                <div key={group.title} className="flex flex-col gap-2">
                  <GroupKicker title={group.title} />
                  <div className="bg-surface/40 divide-y divide-border overflow-hidden rounded-editorial border border-border">
                    {group.rows.map(({ id, ...row }) => (
                      <SettingsRow
                        key={id}
                        {...row}
                        onOpen={() => props.onOpen(id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
        </div>
        <footer className="font-label flex items-center gap-4 border-t border-border px-4 py-2.5 text-[10px] tracking-[0.14em] text-neutral-400 uppercase max-md:hidden">
          <span className="flex items-center gap-1.5">
            <Key>Esc</Key> close
          </span>
          {detail ? (
            <span className="flex items-center gap-1.5">
              <Key>⌫</Key> back
            </span>
          ) : null}
          {tree.views.shortcuts && view !== 'shortcuts' ? (
            <button
              type="button"
              onClick={() => props.onOpen('shortcuts')}
              className="focus-visible:outline-focus ml-auto flex cursor-pointer items-center gap-1.5 text-neutral-300 hover:text-brand-300 focus-visible:outline-2"
            >
              <IconKeyboard aria-hidden="true" className="size-4" />
              Shortcuts
            </button>
          ) : null}
        </footer>
      </section>
    </>
  )
}
