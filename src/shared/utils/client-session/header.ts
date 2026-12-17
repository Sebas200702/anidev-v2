/**
 * Safe DOM synchronization for the header auth slot and player dock auth state.
 *
 * @module shared/utils/client-session/header
 * @remarks
 * Every node is built via `createElement` / `createElementNS` and `textContent`
 * (never `innerHTML`) so user-supplied strings (`name`, `email`, `avatar`)
 * cannot inject markup.
 */
import type { ClientShellUser } from './types'

const SVG_NS = 'http://www.w3.org/2000/svg'

const ITEM_CLASS =
  'font-label text-on-surface hover:bg-surface-raised focus-visible:outline-focus flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-wait disabled:opacity-50'

const ICONS = {
  chevronDown: ['M6 9l6 6l6 -6'],
  userEdit: [
    'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0',
    'M6 21v-2a4 4 0 0 1 4 -4h3.5',
    'M18.42 15.61a2.1 2.1 0 0 1 2.97 2.97l-3.39 3.42h-3v-3l3.42 -3.39',
  ],
  palette: [
    'M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25',
    'M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
  ],
  mailCheck: [
    'M11 19h-6a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v6',
    'M3 7l9 6l9 -6',
    'M15 19l2 2l4 -4',
  ],
  logout2: [
    'M10 8v-2a2 2 0 0 1 2 -2h7a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-7a2 2 0 0 1 -2 -2v-2',
    'M15 12h-12l3 -3',
    'M6 15l-3 -3',
  ],
  login2: [
    'M9 8v-2a2 2 0 0 1 2 -2h7a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-7a2 2 0 0 1 -2 -2v-2',
    'M3 12h13l-3 -3',
    'M13 15l3 -3',
  ],
} as const

const createIcon = (
  doc: Document,
  paths: readonly string[],
  className: string
): SVGSVGElement => {
  const svg = doc.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', className)
  for (const d of paths) {
    const path = doc.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}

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

const buildAccountMenu = (
  doc: Document,
  user: ClientShellUser,
  returnTo: string,
  userKey: string
): HTMLDetailsElement => {
  const query = `?callbackURL=${encodeURIComponent(returnTo)}`
  const details = doc.createElement('details')
  details.setAttribute('data-account-menu', '')
  details.dataset.accountUserKey = userKey
  details.className = 'group/account relative'

  const summary = doc.createElement('summary')
  summary.setAttribute('aria-label', `Account — ${user.name}`)
  summary.className =
    'border-border-strong text-on-surface-muted hover:border-on-surface hover:text-on-surface focus-visible:outline-focus rounded-editorial flex cursor-pointer list-none items-center gap-2 border-2 p-0.5 pr-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden'

  const avatarWrap = doc.createElement('span')
  avatarWrap.className =
    'bg-editorial-accent text-on-brand grid size-7.5 place-items-center overflow-hidden rounded-full text-xs font-bold transition-[width,height] duration-300 group-data-[state=condensed]/header:size-6'

  if (isSafeAvatarUrl(user.avatar)) {
    const img = doc.createElement('img')
    img.setAttribute('src', user.avatar)
    img.setAttribute('alt', '')
    img.className = 'size-full object-cover'
    img.setAttribute('referrerpolicy', 'no-referrer')
    avatarWrap.append(img)
  } else {
    avatarWrap.textContent = computeInitials(user.name)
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
  nameEl.textContent = user.name

  const emailEl = doc.createElement('p')
  emailEl.className = 'text-on-surface-muted truncate font-sans text-sm'
  emailEl.textContent = user.email

  identity.append(nameEl, emailEl)

  const links: Array<{
    label: string
    path: string
    icon: readonly string[]
  }> = [
    {
      label: 'Edit profile',
      path: '/onboarding/profile',
      icon: ICONS.userEdit,
    },
    { label: 'Change theme', path: '/onboarding/theme', icon: ICONS.palette },
  ]
  if (user.canVerifyEmail) {
    links.push({
      label: 'Verify email',
      path: '/onboarding/verify-email',
      icon: ICONS.mailCheck,
    })
  }

  const list = doc.createElement('ul')
  list.className = 'py-1'
  for (const { label, path, icon } of links) {
    const li = doc.createElement('li')
    const anchor = doc.createElement('a')
    anchor.setAttribute('href', `${path}${query}`)
    anchor.className = ITEM_CLASS
    anchor.append(
      createIcon(doc, icon, 'text-on-surface-muted size-4.5'),
      doc.createTextNode(label)
    )
    li.append(anchor)
    list.append(li)
  }

  const footer = doc.createElement('div')
  footer.className = 'border-border border-t py-1'

  const signOutBtn = doc.createElement('button')
  signOutBtn.type = 'button'
  signOutBtn.setAttribute('data-sign-out', '')
  signOutBtn.className = ITEM_CLASS

  const signOutLabel = doc.createElement('span')
  signOutLabel.setAttribute('data-sign-out-label', '')
  signOutLabel.setAttribute('aria-live', 'polite')
  signOutLabel.textContent = 'Sign out'

  signOutBtn.append(
    createIcon(doc, ICONS.logout2, 'text-on-surface-muted size-4.5'),
    signOutLabel
  )
  footer.append(signOutBtn)

  panel.append(identity, list, footer)
  details.append(summary, panel)
  return details
}

const buildSignInLink = (
  doc: Document,
  returnTo: string
): HTMLAnchorElement => {
  const link = doc.createElement('a')
  link.setAttribute(
    'href',
    `/login?callbackURL=${encodeURIComponent(returnTo)}`
  )
  link.setAttribute('aria-label', 'Sign in')
  link.className =
    'button-primary transition-[padding] max-lg:p-2! group-data-[state=condensed]/header:p-2!'

  const label = doc.createElement('span')
  label.className = 'max-lg:hidden group-data-[state=condensed]/header:hidden'
  label.textContent = 'Sign in'

  link.append(createIcon(doc, ICONS.login2, 'size-4'), label)
  return link
}

/**
 * Replaces the header `[data-auth-slot]` with either the signed-in account
 * menu or the anonymous sign-in link.
 */
export const syncHeaderAuth = (
  doc: Document,
  user: ClientShellUser | null,
  returnToOverride?: string
): void => {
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

  if (existingMenu || slot.childElementCount === 0) {
    slot.replaceChildren(buildSignInLink(doc, returnTo))
  }
}

/** Syncs `[data-player-dock]`'s `data-signed-in` attribute with auth state. */
export const syncPlayerDock = (doc: Document, isSignedIn: boolean): void => {
  const dock = doc.querySelector<HTMLElement>('[data-player-dock]')
  if (!dock) return
  dock.dataset.signedIn = isSignedIn ? 'true' : 'false'
}
