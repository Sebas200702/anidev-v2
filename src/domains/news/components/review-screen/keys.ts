/**
 * The keyboard: arrows move in the list and along the tabs, a text field
 * keeps to one line.
 *
 * @module domains/news/components/review-screen/keys
 */
import { navigate } from 'astro:transitions/client'
import { mayLeave } from './dirty'
import { focus } from './go'

const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 }

const move = async (row: HTMLAnchorElement, step: number) => {
  const rows = [
    ...document.querySelectorAll<HTMLAnchorElement>('[data-review-row]'),
  ]
  const next = rows[rows.indexOf(row) + step]
  if (!next || !(await mayLeave(row))) return
  focus.next = 'row'
  navigate(next.href, { history: 'replace' })
}

/** Pasted paragraphs arrive as the one line the field holds. */
export const onPaste = (event: ClipboardEvent) => {
  if (!(event.target as HTMLElement).isContentEditable) return
  const pasted = event.clipboardData?.getData('text/plain')
  if (pasted === undefined) return
  event.preventDefault()
  const line = pasted.replace(/\s+/g, ' ').trim()
  document.execCommand('insertText', false, line)
}

export const onKey = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement
  if (target.isContentEditable && event.key === 'Enter') {
    event.preventDefault()
    return
  }
  // The checked entry holds the group's tab stop, above the search box.
  const isOn =
    event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey)
  const found = isOn
    ? target
        .closest('[data-entry-search]')
        ?.querySelector<HTMLInputElement>('[data-entry-results] input')
    : null
  if (found && target.matches('input[type="search"]')) {
    event.preventDefault()
    found.focus()
    return
  }
  const row = target.closest<HTMLAnchorElement>('[data-review-row]')
  if (row && STEP[event.key]) {
    event.preventDefault()
    void move(row, STEP[event.key])
  }
}
