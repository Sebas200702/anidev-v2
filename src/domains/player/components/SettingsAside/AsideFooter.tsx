/**
 * AsideFooter — the keys of the settings aside as chips (Esc closes, ⌫ goes
 * back) and the shortcuts link; hidden below `md` and on touch screens.
 *
 * @module domains/player/components/SettingsAside/AsideFooter
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconKeyboard } from '@tabler/icons-react'

function Key({ children }: Readonly<{ children: string }>) {
  return (
    <kbd className="font-label rounded-editorial bg-surface text-10 grid h-5 min-w-5 place-items-center border border-neutral-600 px-1 text-neutral-200 not-italic">
      {children}
    </kbd>
  )
}

/** Props of {@link AsideFooter}. */
export interface AsideFooterProps {
  /** Below the root: shows the ⌫ back chip. */
  canGoBack: boolean
  /** The tree has a shortcuts view that is not open. */
  hasShortcuts: boolean
  onShortcuts: () => void
}

/** Footer of the settings aside. */
export function AsideFooter(props: Readonly<AsideFooterProps>) {
  return (
    <footer className="font-label border-border text-10 flex items-center gap-4 border-t px-3 py-2 tracking-[0.14em] text-neutral-400 uppercase max-md:hidden pointer-coarse:hidden">
      <span className="flex items-center gap-1.5">
        <Key>{clientText('Esc')}</Key> {clientText('close')}
      </span>
      {props.canGoBack ? (
        <span className="flex items-center gap-1.5">
          <Key>⌫</Key> {clientText('back')}
        </span>
      ) : null}
      {props.hasShortcuts ? (
        <button
          type="button"
          onClick={props.onShortcuts}
          className="focus-visible:outline-focus hover:text-brand-300 ml-auto flex cursor-pointer items-center gap-1.5 text-neutral-300 focus-visible:outline-2"
        >
          <IconKeyboard aria-hidden="true" className="size-4" />
          {clientText('Shortcuts')}
        </button>
      ) : null}
    </footer>
  )
}
