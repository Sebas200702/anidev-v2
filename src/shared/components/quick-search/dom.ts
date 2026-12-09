/**
 * DOM helpers of the quick-search modal (queries and rendering).
 *
 * @module shared/components/quick-search/dom
 * @remarks
 * Everything is built with `createElement` + `textContent`: API text is never
 * interpreted as HTML.
 */
import type { QuickSearchRow } from './types'

const query = <T extends HTMLElement>(selector: string): T | null =>
  document.querySelector<T>(`#quick-search ${selector}`)

/** Live elements of the dialog currently in the document. */
export const getParts = () => {
  const dialog = document.querySelector<HTMLDialogElement>('#quick-search')
  const input = query<HTMLInputElement>('[data-qs-input]')
  const results = query<HTMLUListElement>('[data-qs-results]')
  const empty = query<HTMLElement>('[data-qs-empty]')
  const status = query<HTMLElement>('[data-qs-status]')
  const all = query<HTMLAnchorElement>('[data-qs-all]')
  const history = query<HTMLElement>('[data-qs-history]')
  const historyList = query<HTMLUListElement>('[data-qs-history-list]')
  if (!dialog || !input || !results || !empty || !status || !all) return null
  return { dialog, input, results, empty, status, all, history, historyList }
}

export type QuickSearchParts = NonNullable<ReturnType<typeof getParts>>

const make = (tag: string, className: string, text?: string) => {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

/** Renders hits as `role=option` links; the first one is not pre-selected. */
export const renderRows = (list: HTMLUListElement, rows: QuickSearchRow[]) => {
  list.replaceChildren(
    ...rows.map((row) => {
      const item = make('li', '')
      item.id = `qs-${row.id}`
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', 'false')

      const link = make(
        'a',
        'flex items-center gap-3.5 rounded-editorial border border-transparent px-3 py-2 transition-colors hover:bg-surface-overlay'
      )
      link.setAttribute('href', row.href)
      link.setAttribute('tabindex', '-1')

      const thumb = make(
        'span',
        'border-border h-14 w-10 shrink-0 overflow-hidden rounded-editorial border bg-surface'
      )
      if (row.imageUrl) {
        const image = make('img', 'h-full w-full object-cover')
        image.setAttribute('src', row.imageUrl)
        image.setAttribute('alt', '')
        image.setAttribute('loading', 'lazy')
        thumb.append(image)
      }

      const text = make('span', 'flex min-w-0 flex-1 flex-col gap-1')
      text.append(
        make(
          'span',
          'font-heading text-on-surface truncate text-sm font-semibold',
          row.title
        ),
        make('span', 'text-on-surface-muted truncate text-xs', row.meta)
      )
      link.append(thumb, text)
      if (row.score) {
        link.append(
          make(
            'span',
            'font-heading text-warning text-xs font-semibold',
            `★ ${row.score}`
          )
        )
      }
      item.append(link)
      return item
    })
  )
}

/** Renders the recent-search links (each opens the full search page). */
export const renderHistory = (
  list: HTMLUListElement,
  entries: { label: string; href: string }[]
) => {
  list.replaceChildren(
    ...entries.map(({ label, href }) => {
      const item = make('li', '')
      const link = make(
        'a',
        'font-heading text-on-surface hover:bg-surface-overlay block rounded-editorial px-2 py-2 text-sm font-semibold',
        label
      )
      link.setAttribute('href', href)
      item.append(link)
      return item
    })
  )
}

/** Marks one option as active for the combobox; `-1` clears it. */
export const setActiveRow = (parts: QuickSearchParts, index: number) => {
  const options = [...parts.results.children] as HTMLElement[]
  options.forEach((option, position) => {
    const active = position === index
    option.setAttribute('aria-selected', String(active))
    const link = option.firstElementChild
    link?.setAttribute('aria-current', String(active))
    link?.classList.toggle('border-transparent', !active)
    link?.classList.toggle('border-brand-500', active)
    link?.classList.toggle('bg-surface-overlay', active)
    if (active) option.scrollIntoView({ block: 'nearest' })
  })
  const activeId = options[index]?.id
  if (activeId) parts.input.setAttribute('aria-activedescendant', activeId)
  else parts.input.removeAttribute('aria-activedescendant')
}
