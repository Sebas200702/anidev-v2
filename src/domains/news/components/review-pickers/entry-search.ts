/**
 * Searches the catalog from the entry picker and lists what it finds as entry
 * radios, so a chosen one is saved like any other.
 *
 * @module domains/news/components/review-pickers/entry-search
 */
import { optionNode, previewNode } from './entry-nodes'
import { type Catalog, type EntryOption, toOptions } from './entry-options'

const CATALOGS: Catalog[] = ['anime', 'manga', 'staff']
const PER_CATALOG = 5
const WAIT_MS = 300

const read = async (q: string, type: Catalog): Promise<EntryOption[]> => {
  const query = new URLSearchParams({ q, type, limit: String(PER_CATALOG) })
  const response = await fetch(`/api/search?${query}`)
  if (!response.ok) throw new Error(String(response.status))
  return toOptions(type, (await response.json()).data ?? [])
}

/** The chosen result stays when the next search is drawn. */
const draw = (box: HTMLElement, options: EntryOption[]) => {
  const list = box.querySelector('[data-entry-results]') as HTMLElement
  const kept = list.querySelector('input:checked')?.closest('label')
  const value = kept?.querySelector('input')?.value
  const card = value
    ? list.querySelector(`template[data-entry-card="${value}"]`)
    : null
  const inputs = box
    .closest('form')
    ?.querySelectorAll<HTMLInputElement>('[name="entry"]')
  const known = new Set(
    [...(inputs ?? [])]
      .filter((input) => !list.contains(input))
      .map((input) => input.value)
  )
  const fresh = options.filter(
    (one) => one.value !== value && !known.has(one.value)
  )
  list.replaceChildren(
    ...[kept, card].flatMap((node) => (node ? [node] : [])),
    ...fresh.flatMap((one) => [optionNode(one), previewNode(one)])
  )
  return fresh.length
}

let timer: ReturnType<typeof setTimeout> | undefined
let asked = 0

export const searchEntries = (input: HTMLInputElement) => {
  const box = input.closest('[data-entry-search]') as HTMLElement
  const status = box.querySelector('[role="status"]') as HTMLElement
  clearTimeout(timer)
  const run = ++asked
  const q = input.value.trim()
  if (q.length < 2) {
    status.textContent = ''
    draw(box, [])
    return
  }
  timer = setTimeout(async () => {
    status.textContent = 'Searching…'
    try {
      const all = await Promise.all(CATALOGS.map((type) => read(q, type)))
      // A slower answer never replaces a newer one.
      if (run !== asked) return
      const count = draw(box, all.flat())
      status.textContent = count ? `${count} results` : 'Nothing found'
    } catch {
      if (run === asked) status.textContent = 'The search failed. Try again.'
    }
  }, WAIT_MS)
}
