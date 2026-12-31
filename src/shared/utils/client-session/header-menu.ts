/**
 * Safe DOM builder for the header account menu (guest and signed-in).
 *
 * @module shared/utils/client-session/header-menu
 * @remarks Built with `createElement` and `textContent` only, never `innerHTML`.
 */
import type {
  accountMenuEntries,
  guestAuthEntries,
} from '@components/account-menu/entries'
import { accountMenuEnglish } from '@components/account-menu/messages.en'
import { readMessages } from '@shared/i18n/client'
import { format, labelOf } from '@shared/i18n/messages'
import { computeInitials, isSafeAvatarUrl } from './avatar'
import { createIcon, ICONS } from './icons'

const ITEM_CLASS =
  'font-label text-on-surface hover:bg-surface-raised focus-visible:outline-focus flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-wait disabled:opacity-50'

export interface MenuView {
  readonly name: string
  readonly note: string
  readonly avatar: string | null
  readonly entries: ReturnType<typeof accountMenuEntries>
  /** Anchors of the footer; the signed-in menu has the sign-out button instead. */
  readonly footerLinks: ReturnType<typeof guestAuthEntries>
  readonly key: string
  readonly guest: boolean
}

const messages = () => readMessages('account-menu', accountMenuEnglish)

const buildEntryAnchor = (
  doc: Document,
  { label, href, icon }: MenuView['entries'][number]
): HTMLAnchorElement => {
  const anchor = doc.createElement('a')
  anchor.setAttribute('href', href)
  anchor.className = ITEM_CLASS
  anchor.append(
    createIcon(doc, ICONS[icon], 'text-on-surface-muted size-4.5'),
    doc.createTextNode(labelOf(messages(), label))
  )
  return anchor
}

export const buildMenu = (
  doc: Document,
  view: MenuView
): HTMLDetailsElement => {
  const details = doc.createElement('details')
  details.dataset.accountMenu = ''
  details.setAttribute('name', 'header-menu')
  details.dataset.accountUserKey = view.key
  if (view.guest) details.dataset.accountGuest = ''
  details.className = 'group/account relative'

  const summary = doc.createElement('summary')
  summary.setAttribute(
    'aria-label',
    format(messages().accountOf, { name: view.name })
  )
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
    if (entry.phoneOnly) li.className = 'md:hidden'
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
    signOutLabel.textContent = messages()['Sign out']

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
