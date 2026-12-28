/**
 * Lazy panels of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/script
 * @remarks
 * Only the first panel arrives with the HTML. Choosing another tab (click or
 * arrow keys: the radio's `change`) fetches that panel's partial once and
 * swaps it in; hovering or focusing a tab prefetches it. The visible panel
 * and the tab styles stay CSS-driven (`:has()` on the checked radio). A failed
 * fetch leaves a retry button in the panel and the tabs fully usable.
 */
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { clientText } from '@shared/i18n/translate/client'
import { createPanelLoader } from './panel-loader'

const SKELETON =
  '<div aria-hidden="true" class="skeleton-block h-full min-h-80 rounded-none"></div>'

/** Marks a panel as showing its content, a placeholder or an error. */
const setState = (panel: HTMLElement, state: string) => {
  panel.dataset.state = state
  if (state === 'loading') panel.setAttribute('aria-busy', 'true')
  else panel.removeAttribute('aria-busy')
}

const showError = (panel: HTMLElement) => {
  setState(panel, 'error')
  const box = document.createElement('div')
  box.setAttribute('role', 'alert')
  box.className =
    'grid h-full min-h-80 place-content-center gap-3 p-9 text-center'
  const message = document.createElement('p')
  message.className = 'text-on-surface-muted text-sm'
  message.textContent = clientText('This pick could not be loaded.')
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.dataset.dossierRetry = ''
  retry.className = 'button-secondary justify-self-center'
  retry.textContent = clientText('Try again')
  box.append(message, retry)
  panel.replaceChildren(box)
}

/**
 * Wires the dossier's lazy panels.
 *
 * @param root - Document (or fragment) holding the `[data-dossier]` block
 * @returns A function that removes the listeners
 */
export const initHomeDossier = (root: ParentNode = document): (() => void) => {
  const dossier = root.querySelector<HTMLElement>('[data-dossier]')
  if (!dossier) return () => {}
  const fetchPanel = createPanelLoader()
  const load = (href: string) => fetchPanel(localizeHref(href, pageLocale()))

  const panelAt = (index: string | undefined) =>
    dossier.querySelector<HTMLElement>(`[data-dossier-panel="${index}"]`)

  const ensure = async (panel: HTMLElement | null) => {
    const href = panel?.dataset.dossierSrc
    if (!panel || !href || panel.dataset.state === 'ready') return
    if (panel.dataset.state === 'loading') return
    setState(panel, 'loading')
    panel.innerHTML = SKELETON
    const html = await load(href)
    if (html === undefined) return showError(panel)
    panel.innerHTML = html
    setState(panel, 'ready')
  }

  const onChange = (event: Event) => {
    const radio = (event.target as HTMLElement).closest<HTMLInputElement>(
      '[data-dossier-radio]'
    )
    if (radio?.checked) void ensure(panelAt(radio.dataset.dossierRadio))
  }

  const onIntent = (event: Event) => {
    const target = event.target as HTMLElement
    const index =
      target.closest<HTMLElement>('[data-dossier-tab]')?.dataset.dossierTab ??
      target.closest<HTMLElement>('[data-dossier-radio]')?.dataset.dossierRadio
    const href = panelAt(index)?.dataset.dossierSrc
    if (href) void load(href)
  }

  const onClick = (event: MouseEvent) => {
    const retry = (event.target as HTMLElement).closest('[data-dossier-retry]')
    const panel = retry?.closest<HTMLElement>('[data-dossier-panel]')
    if (panel) void ensure(panel)
  }

  dossier.addEventListener('change', onChange)
  dossier.addEventListener('pointerover', onIntent)
  dossier.addEventListener('focusin', onIntent)
  dossier.addEventListener('click', onClick)

  // Back/forward restores the checked radio: load the panel it selects.
  const checked = dossier.querySelector<HTMLInputElement>(
    '[data-dossier-radio]:checked'
  )
  void ensure(panelAt(checked?.dataset.dossierRadio))

  return () => {
    dossier.removeEventListener('change', onChange)
    dossier.removeEventListener('pointerover', onIntent)
    dossier.removeEventListener('focusin', onIntent)
    dossier.removeEventListener('click', onClick)
  }
}
