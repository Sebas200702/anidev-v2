/**
 * SettingsAsideView — the settings aside, presentational.
 *
 * @module domains/player/components/SettingsAside/SettingsAsideView
 * @remarks A narrow column over the frame (a bottom sheet on an upright
 * phone). One slim header line: ← below the root, the title (with the
 * crumb at the root) and ✕. The root is a flat list, one line per setting with its value on the
 * right, and a hairline between groups, so it fits a landscape phone without
 * scrolling. In the page it stays under the sticky header (z-20) and over
 * the docked video (z-10); in fullscreen it covers the controls. The scrim
 * only dims, so changes show on the picture; a press on it closes it. Each
 * level slides in from the side it came from. While closing it is inert and
 * drops `data-settings-aside`, so it already reads as closed.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconArrowLeft, IconX } from '@tabler/icons-react'
import type { Ref } from 'react'
import {
  PANEL_BUTTON,
  PANEL_SURFACE,
  motionClass,
  placementClass,
  scrimClass,
} from './aside-classes'
import { AsideFooter } from './AsideFooter'
import { SettingsRow } from './pieces'
import type { SettingsTree } from './types'

export interface SettingsAsideViewProps {
  tree: SettingsTree
  /** Open detail view id; `undefined` at the root. */
  view?: string
  onOpen: (view: string) => void
  onBack: () => void
  onClose: () => void
  panelRef?: Ref<HTMLDialogElement>
  /** Phone bottom sheet instead of the aside over the video. */
  isSheet?: boolean
  /** Running its way out: inert, animating backwards. */
  isClosing?: boolean
  /** Which side a new level slides in from. */
  direction?: 'forward' | 'back'
  /** Over the fullscreen picture: covers the controls too. */
  isFullscreen?: boolean
}

export function SettingsAsideView(props: Readonly<SettingsAsideViewProps>) {
  const { tree, view } = props
  const detail = view ? tree.views[view] : undefined
  const { isSheet, isClosing } = props
  const motion = motionClass(isSheet, isClosing)
  const placement = placementClass(isSheet, props.isFullscreen)
  const viewMotion =
    props.direction === 'back' ? 'animate-view-back' : 'animate-view-forward'
  return (
    <>
      <div
        aria-hidden="true"
        data-settings-scrim
        className={scrimClass(isSheet, isClosing, props.isFullscreen)}
      />
      <dialog
        open
        ref={props.panelRef}
        aria-label={clientText('Settings')}
        tabIndex={-1}
        data-settings-aside={isClosing ? undefined : true}
        data-settings-closing={isClosing ? true : undefined}
        inert={isClosing}
        className={`${PANEL_SURFACE} ${motion} ${placement}`}
      >
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border pr-1 pl-3">
          {detail ? (
            <button
              type="button"
              aria-label={clientText('Back')}
              onClick={props.onBack}
              className={`${PANEL_BUTTON} -ml-2`}
            >
              <IconArrowLeft aria-hidden="true" className="size-5" />
            </button>
          ) : null}
          <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
            <h2 className="font-heading truncate text-13 font-bold tracking-[0.08em] text-neutral-50 uppercase">
              {detail?.title ?? clientText('Settings')}
            </h2>
            {detail ? null : (
              <span className="font-label shrink-0 text-10 tracking-[0.12em] text-neutral-400 uppercase">
                {tree.crumb}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label={clientText('Close settings')}
            onClick={props.onClose}
            className={PANEL_BUTTON}
          >
            <IconX aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div
          key={view ?? 'root'}
          className={`scrollbar-plain flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain ${detail ? 'gap-3 p-2' : 'divide-y divide-border'} ${viewMotion}`}
        >
          {detail
            ? detail.render()
            : tree.groups.map((group) => (
                <section
                  key={group.title}
                  aria-label={group.title}
                  className="flex flex-col p-1"
                >
                  {group.rows.map(({ id, ...row }) => (
                    <SettingsRow
                      key={id}
                      {...row}
                      onOpen={() => props.onOpen(id)}
                    />
                  ))}
                </section>
              ))}
        </div>
        <AsideFooter
          canGoBack={detail !== undefined}
          hasShortcuts={Boolean(tree.views.shortcuts) && view !== 'shortcuts'}
          onShortcuts={() => props.onOpen('shortcuts')}
        />
      </dialog>
    </>
  )
}
