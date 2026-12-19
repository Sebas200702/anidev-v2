/**
 * Safe DOM synchronization for the header auth slot and player dock auth state.
 *
 * @module shared/utils/client-session/header
 * @remarks
 * Every node is built via `createElement` / `createElementNS` and `textContent`
 * (never `innerHTML`) so user-supplied strings (`name`, `email`, `avatar`)
 * cannot inject markup.
 */
import {
  accountMenuEntries,
  GUEST_NAME,
  GUEST_NOTE,
  guestAuthEntries,
  guestMenuEntries,
} from '@components/account-menu/entries'
import { createIcon, ICONS } from './icons'
import { readLocalProfile } from './local-profile'
import { isRealUser } from './real-user'
import type { ClientShellUser } from './types'

const ITEM_CLASS =
  'font-label text-on-surface hover:bg-surface-raised focus-visible:outline-focus flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-wait disabled:opacity-50'

const isSafeAvatarUrl = (url: string | null): url is string => {
  if (!url) return false
  if (url.startsWith('/') && !url.startsWith('//')) return true
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

const computeInitials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

const resolveReturnTo = (doc: Document, overridePath?: string): string => {
  if (overridePath) return overridePath
  const loc = doc.defaultView?.location ?? window.location
  return `${loc.pathname}${loc.search}`
}

interface MenuView {
  readonly name: string
  readonly note: string
  readonly avatar: string | null
  readonly entries: ReturnType<typeof accountMenuEntries>
  /** Anchors of the footer; the signed-in menu has the sign-out button instead. */
  readonly footerLinks: ReturnType<typeof guestAuthEntries>
  readonly key: string
  readonly guest: boolean
}

const buildEntryAnchor = (
  doc: Document,
  { label, href, icon }: MenuView['entries'][number]
): HTMLAnchorElement => {
  const anchor = doc.createElement('a')
  anchor.setAttribute('href', href)
  anchor.className = ITEM_CLASS
  anchor.append(
    createIcon(doc, ICONS[icon], 'text-on-surface-muted size-4.5'),
    doc.createTextNode(label)
  )
  return anchor
}

const buildMenu = (doc: Document, view: MenuView): HTMLDetailsElement => {
  const details = doc.createElement('details')
  details.dataset.accountMenu = ''
  details.dataset.accountUserKey = view.key
  if (view.guest) details.dataset.accountGuest = ''
  details.className = 'group/account relative'

  const summary = doc.createElement('summary')
  summary.setAttribute('aria-label', `Account — ${view.name}`)
  summary.className =
    'border-border-strong text-on-surface-muted hover:border-on-surface hover:text-on-surface focus-visible:outline-focus rounded-editorial flex cursor-pointer list-none items-center gap-2 border-2 p-0.5 pr-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden'

  const avatarWrap = doc.createElement('span')
  avatarWrap.className =
    'bg-editorial-accent text-on-brand grid size-7.5 place-items-center overflow-hidden rounded-full text-xs font-bold transition-[width,height] duration-300 group-data-[state=condensed]/header:size-6'

  if (isSafeAvatarUrl(view.avatar)) {
    const img = doc.createElement('img')
    img.setAttribute('src', view.avatar)
    img.setAttribute('alt', '')
    img.className = 'size-full object-cover'
    img.setAttribute('referrerpolicy', 'no-referrer')
    avatarWrap.append(img)
  } else {
    avatarWrap.textContent = computeInitials(view.name)
  }

  summary.append(
    avatarWrap,
    createIcon(
      doc,
      ICONS.chevronDown,
      'size-3.5 transition-transform group-open/account:rotate-180 motion-reduce:transition-none'
    )
  )

  const panel = doc.createElement('div')
  panel.className =
    'border-border-strong bg-surface rounded-editorial shadow-hard absolute top-full right-0 z-30 mt-2 w-[min(17rem,calc(100vw-2rem))] border'

  const identity = doc.createElement('div')
  identity.className = 'border-border border-b px-4 py-3'

  const nameEl = doc.createElement('p')
  nameEl.className = 'truncate font-bold'
  nameEl.textContent = view.name

  const noteEl = doc.createElement('p')
  noteEl.className = 'text-on-surface-muted truncate font-sans text-sm'
  noteEl.textContent = view.note

  identity.append(nameEl, noteEl)

  const list = doc.createElement('ul')
  list.className = 'py-1'
  for (const entry of view.entries) {
    const li = doc.createElement('li')
    li.append(buildEntryAnchor(doc, entry))
    list.append(li)
  }

  const footer = doc.createElement('div')
  footer.className = 'border-border border-t py-1'

  if (view.guest) {
    for (const entry of view.footerLinks) {
      const anchor = buildEntryAnchor(doc, entry)
      anchor.dataset.astroReload = ''
      footer.append(anchor)
    }
  } else {
    const signOutBtn = doc.createElement('button')
    signOutBtn.type = 'button'
    signOutBtn.dataset.signOut = ''
    signOutBtn.className = ITEM_CLASS

    const signOutLabel = doc.createElement('span')
    signOutLabel.dataset.signOutLabel = ''
    signOutLabel.setAttribute('aria-live', 'polite')
    signOutLabel.textContent = 'Sign out'

    signOutBtn.append(
      createIcon(doc, ICONS.logout2, 'text-on-surface-muted size-4.5'),
      signOutLabel
    )
    footer.append(signOutBtn)
  }

  panel.append(identity, list, footer)
  details.append(summary, panel)
  return details
}

const buildAccountMenu = (
  doc: Document,
  user: ClientShellUser,
  returnTo: string,
  userKey: string
): HTMLDetailsElement =>
  buildMenu(doc, {
    name: user.name,
    note: user.email,
    avatar: user.avatar,
    entries: accountMenuEntries(returnTo, user.canVerifyEmail),
    footerLinks: [],
    key: userKey,
    guest: false,
  })

const buildGuestMenu = (
  doc: Document,
  returnTo: string,
  key: string
): HTMLDetailsElement => {
  const local = readLocalProfile()
  return buildMenu(doc, {
    name: local.name ?? GUEST_NAME,
    note: GUEST_NOTE,
    avatar: local.avatar,
    entries: guestMenuEntries(),
    footerLinks: guestAuthEntries(returnTo),
    key,
    guest: true,
  })
}

/**
 * Replaces the header `[data-auth-slot]` with either the signed-in account
 * menu or the visitor's local profile menu. An anonymous (guest) session is a
 * visitor here: no avatar, no profile menu, no sign out.
 */
export const syncHeaderAuth = (
  doc: Document,
  shellUser: ClientShellUser | null,
  returnToOverride?: string
): void => {
  const user = isRealUser(shellUser) ? shellUser : null
  const slot = doc.querySelector<HTMLElement>('[data-auth-slot]')
  if (!slot) return
  const returnTo = resolveReturnTo(doc, returnToOverride)
  const existingMenu = slot.querySelector<HTMLDetailsElement>(
    'details[data-account-menu]'
  )

  if (user) {
    const userKey = JSON.stringify([
      user.id,
      user.name,
      user.email,
      user.avatar,
      user.canVerifyEmail,
      returnTo,
    ])
    if (existingMenu?.dataset.accountUserKey === userKey) return
    const wasOpen = Boolean(existingMenu?.open)
    const menu = buildAccountMenu(doc, user, returnTo, userKey)
    menu.open = wasOpen
    slot.replaceChildren(menu)
    return
  }

  // Visitor: the local profile menu, with Sign in at its bottom.
  const local = readLocalProfile()
  const guestKey = JSON.stringify(['guest', local.name, local.avatar, returnTo])
  if (existingMenu?.dataset.accountUserKey === guestKey) return
  const wasOpen = Boolean(existingMenu?.open)
  const menu = buildGuestMenu(doc, returnTo, guestKey)
  menu.open = wasOpen
  slot.replaceChildren(menu)
}

/** Syncs `[data-player-dock]`'s `data-signed-in` attribute with auth state. */
export const syncPlayerDock = (doc: Document, isSignedIn: boolean): void => {
  const dock = doc.querySelector<HTMLElement>('[data-player-dock]')
  if (!dock) return
  dock.dataset.signedIn = isSignedIn ? 'true' : 'false'
}
