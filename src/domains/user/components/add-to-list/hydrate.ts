/**
 * Client-side hydration for anonymous SSR {@link AddToList} controls.
 *
 * @module domains/user/components/add-to-list/hydrate
 * @remarks
 * Catalog HTML renders `<SignInPrompt>` plus an inert `<template>` holding the
 * empty `<ListForm>`. Once `loadClientShell()` answers, the form replaces the
 * prompt for everybody (a visitor's first save creates a guest session). For
 * a viewer with a session this module fetches `GET /api/user/lists` (single-flight cached in memory
 * per tab, invalidated on list mutations), clones the template, populates the
 * current status and button state, swaps it in, and binds the form handlers.
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'
import { loadClientShell } from '@utils/client-session'
import { DEFAULT_LIST_STATUS, LIST_ENDPOINT } from './constants'
import { getSubmitLabel, toListStatus } from './helpers'

export interface UserListSummaryItem {
  animeId: number
  status: UserListStatus
  isFavorite?: boolean
  score?: number | null
}

type ListsFetcher = (url: string, init?: RequestInit) => Promise<Response>

const browserFetch: ListsFetcher = (url, init) => fetch(url, init)

let cachedListsPromise: Promise<UserListSummaryItem[] | null> | null = null

/** Clears the in-memory `/api/user/lists` cache so the next hydration refetches. */
export const invalidateUserListsCache = (): void => {
  cachedListsPromise = null
}

const readListItems = (body: unknown): UserListSummaryItem[] | null => {
  if (typeof body !== 'object' || body == null) return null
  const { data } = body as { data?: unknown }
  if (!Array.isArray(data)) return null
  return data.filter(
    (item): item is UserListSummaryItem =>
      typeof item === 'object' &&
      item != null &&
      typeof (item as { animeId?: unknown }).animeId === 'number' &&
      typeof (item as { status?: unknown }).status === 'string'
  )
}

/**
 * Fetches the signed-in viewer's list entries with single-flight in-memory caching.
 */
export const fetchUserLists = (
  fetcher: ListsFetcher = browserFetch
): Promise<UserListSummaryItem[] | null> => {
  if (cachedListsPromise) return cachedListsPromise
  cachedListsPromise = fetcher(LIST_ENDPOINT, { credentials: 'same-origin' })
    .then(async (response) => {
      if (!response.ok) {
        cachedListsPromise = null
        return null
      }
      const body: unknown = await response.json().catch(() => undefined)
      const items = readListItems(body)
      if (!items) cachedListsPromise = null
      return items
    })
    .catch(() => {
      cachedListsPromise = null
      return null
    })
  return cachedListsPromise
}

const populateForm = (
  formRoot: HTMLElement,
  entry: UserListSummaryItem | null
): void => {
  const hasEntry = entry !== null
  formRoot.dataset.hasEntry = String(hasEntry)
  const select = formRoot.querySelector<HTMLSelectElement>('[data-list-select]')
  if (select) {
    select.value = entry ? toListStatus(entry.status) : DEFAULT_LIST_STATUS
  }
  const submit = formRoot.querySelector<HTMLButtonElement>('[data-list-submit]')
  if (submit) {
    submit.toggleAttribute('data-in-list', hasEntry)
    const label = submit.querySelector('[data-list-submit-label]') ?? submit
    label.textContent = getSubmitLabel(hasEntry)
  }
  const remove = formRoot.querySelector<HTMLButtonElement>('[data-list-remove]')
  if (remove) {
    remove.hidden = !hasEntry
  }
}

/**
 * Hydrates any `[data-add-to-list-root]` wrapper that still holds the form
 * `<template>` once the client session has resolved (account, guest or none).
 */
export const hydrateAddToListRoots = async (
  roots: HTMLElement[],
  bindForm: (formRoot: HTMLElement) => (() => void) | undefined,
  isCancelled: () => boolean,
  fetcher: ListsFetcher = browserFetch
): Promise<(() => void)[]> => {
  const pending = roots.filter(
    (root) =>
      root.querySelector<HTMLTemplateElement>(
        'template[data-add-to-list-form-template]'
      ) !== null
  )
  if (pending.length === 0) return []

  const shell = await loadClientShell().catch(() => null)
  if (isCancelled()) return []

  // A visitor gets the form too: their first save creates a guest session
  // (`ensureSession`), so there is nothing to look up yet. A guest session or
  // an account has lists to read.
  const lists = shell?.user ? await fetchUserLists(fetcher) : []
  if (isCancelled() || !lists) return []

  const disposers: (() => void)[] = []
  for (const root of pending) {
    if (root.isConnected === false) continue
    const malId = Number(root.dataset.malId)
    if (!Number.isInteger(malId)) continue
    const template = root.querySelector<HTMLTemplateElement>(
      'template[data-add-to-list-form-template]'
    )
    if (!template) continue

    const entry = lists.find((item) => item.animeId === malId) ?? null
    const fragment = template.content.cloneNode(true) as DocumentFragment
    const formRoot = fragment.querySelector<HTMLElement>('[data-add-to-list]')
    if (!formRoot) continue

    populateForm(formRoot, entry)
    root.replaceChildren(fragment)
    const dispose = bindForm(formRoot)
    if (dispose) disposers.push(dispose)
  }
  return disposers
}
