/**
 * Popover slots of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/bar-menus
 * @remarks
 * Builds the open menu (if any) for each ticket; fullscreen opens upward.
 */
import type { ReactNode } from 'react'
import { FitMenu, LanguageMenu, ReadingMenu } from './MangaMenus'
import type { MangaDockBarViewProps } from './MangaDockBarView'

/** Menu node per ticket; `null` while that menu is closed. */
export function renderBarMenus(
  props: MangaDockBarViewProps
): Record<'language' | 'reading' | 'fit', ReactNode> {
  const close = () => props.onMenu(null)
  const placement = props.isImmersive ? 'top' : 'auto'
  return {
    language:
      props.openMenu === 'language' ? (
        <LanguageMenu
          placement={placement}
          languages={props.languages}
          language={props.language}
          notice={props.languageNotice}
          onClose={close}
          onPick={props.onLanguage}
        />
      ) : null,
    reading:
      props.openMenu === 'reading' ? (
        <ReadingMenu
          placement={placement}
          mode={props.mode}
          direction={props.direction}
          onMode={props.onMode}
          onDirection={props.onDirection}
          onTapZones={props.onTapZones}
          onClose={close}
        />
      ) : null,
    fit:
      props.openMenu === 'fit' ? (
        <FitMenu
          placement={placement}
          fit={props.fit}
          onPick={props.onFit}
          onClose={close}
        />
      ) : null,
  }
}
