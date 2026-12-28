/**
 * The browser side of the Grid/List switch.
 *
 * @module shared/components/view-switch/client
 * @remarks
 * One preference drives every list. It lives on `<html>` as
 * `data-search-view` (`SettingsBoot` writes it before paint from
 * `site.search.view`) and `styles/view-switch.css` reads it. Choosing on any
 * switch sets it, checks the other switches and fires
 * {@link VIEW_CHOSEN_EVENT}, which the settings domain stores.
 */

/** Fired on `document` with the chosen view as `detail`. */
export const VIEW_CHOSEN_EVENT = 'view:chosen'

const RADIO = 'input[data-view-radio]'

/** Checks the chosen view on every switch, or its own default without one. */
export const syncViewSwitches = (scope: ParentNode = document): void => {
  const chosen = document.documentElement.dataset.searchView
  for (const input of scope.querySelectorAll<HTMLInputElement>(RADIO)) {
    input.checked = chosen ? input.value === chosen : input.defaultChecked
  }
}

const choose = (event: Event) => {
  const input = event.target
  if (!(input instanceof HTMLInputElement) || !input.matches(RADIO)) return
  document.documentElement.dataset.searchView = input.value
  syncViewSwitches()
  document.dispatchEvent(
    new CustomEvent(VIEW_CHOSEN_EVENT, { detail: input.value })
  )
}

/** Listens once, and syncs each switch as it enters the page. */
export const initViewSwitches = (): void => {
  // The same functions every time, so a second call adds nothing.
  document.addEventListener('change', choose)
  document.addEventListener('settings:applied', syncAll)
  if (customElements.get('view-switch')) return
  customElements.define(
    'view-switch',
    class extends HTMLElement {
      connectedCallback() {
        syncViewSwitches(this)
      }
    }
  )
}

const syncAll = () => syncViewSwitches()
