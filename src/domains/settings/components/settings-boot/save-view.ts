/**
 * Stores the view chosen on any list as the "Show lists as" preference.
 *
 * @module domains/settings/components/settings-boot/save-view
 * @remarks
 * The switch already marked the page; this keeps the choice for the next one,
 * under the same key as the settings page, so it reaches the account too.
 */
import { VIEW_CHOSEN_EVENT } from '@components/view-switch/client'
import { writeSetting } from '@settings/utils/settings-store'

const save = (event: Event) =>
  writeSetting('site.search.view', (event as CustomEvent<string>).detail)

/** Listens for choices; calling it again adds nothing. */
export const initViewPreference = (): void => {
  document.addEventListener(VIEW_CHOSEN_EVENT, save)
}
