/**
 * Bootstraps the client session shell and keeps it in sync across Astro View
 * Transitions and OS colour-scheme changes.
 *
 * @module shared/utils/client-session/runtime
 */
import { initAccountMenu } from '@components/account-menu/script'
import { syncGuestNotice } from '@components/anonymous-notice/script'
import { syncHeaderAuth, syncPlayerDock } from './header'
import { isRealUser } from './real-user'
import {
  hasConfirmedAnonymous,
  loadClientShell,
  readCachedAppearance,
  readCachedShell,
  SHELL_CHANGED_EVENT,
} from './storage'
import { applyThemeToDocument, applyTitleLogos } from './theme'
import type { ClientShellData, ClientThemeMode } from './types'

interface BeforeSwapEvent extends Event {
  readonly newDocument?: Document
  readonly to?: URL
}

let initialized = false

const applyShellToDocument = (
  doc: Document,
  shell: ClientShellData,
  returnToOverride?: string
): void => {
  syncGuestNotice(doc)
  // A guest session is not an account: the page looks like a visitor's.
  if (!isRealUser(shell.user)) {
    revertDocumentToAnonymous(doc, returnToOverride)
    return
  }
  applyThemeToDocument(doc, shell.appearance)
  applyTitleLogos(doc, shell.appearance.themeMode)
  syncHeaderAuth(doc, shell.user, returnToOverride)
  syncPlayerDock(doc, true)
}

const revertDocumentToAnonymous = (
  doc: Document,
  returnToOverride?: string
): void => {
  applyThemeToDocument(doc, null)
  applyTitleLogos(doc, 'dark')
  syncHeaderAuth(doc, null, returnToOverride)
  syncPlayerDock(doc, false)
  // A visitor's own look, if they chose one, shares `#user-theme`.
  if (doc === document) window.applySettings?.()
}

const syncFromCache = (doc: Document, returnToOverride?: string): void => {
  const shell = readCachedShell()
  if (shell) {
    applyShellToDocument(doc, shell, returnToOverride)
    return
  }
  const appearance = readCachedAppearance()
  if (appearance) {
    applyThemeToDocument(doc, appearance)
    applyTitleLogos(doc, appearance.themeMode)
  }
}

const reconcileWithServer = (): void => {
  void loadClientShell().then((shell) => {
    if (shell) {
      applyShellToDocument(document, shell)
    } else if (hasConfirmedAnonymous()) {
      revertDocumentToAnonymous(document)
    }
  })
}

/**
 * Idempotent client shell boot called from `base-layout.astro`.
 */
export const initClientShell = (): void => {
  if (initialized || typeof document === 'undefined') return
  initialized = true

  initAccountMenu()
  syncFromCache(document)
  // A guest session created on this page reveals the notice at once.
  document.addEventListener(SHELL_CHANGED_EVENT, () => syncGuestNotice())
  reconcileWithServer()

  document.addEventListener('astro:before-swap', (event) => {
    const { newDocument, to } = event as BeforeSwapEvent
    if (!newDocument) return
    const nextPath = to ? `${to.pathname}${to.search}` : undefined
    syncFromCache(newDocument, nextPath)
  })

  document.addEventListener('astro:page-load', () => {
    const shell = readCachedShell()
    if (shell) {
      applyShellToDocument(document, shell)
    } else if (hasConfirmedAnonymous()) {
      revertDocumentToAnonymous(document)
    } else {
      const appearance = readCachedAppearance()
      if (appearance) {
        applyThemeToDocument(document, appearance)
        applyTitleLogos(document, appearance.themeMode)
      }
    }
    reconcileWithServer()
  })

  const media = window.matchMedia?.('(prefers-color-scheme: light)')
  media?.addEventListener?.('change', () => {
    const mode =
      readCachedShell()?.appearance.themeMode ??
      readCachedAppearance()?.themeMode ??
      (document.documentElement.dataset.themeMode as
        | ClientThemeMode
        | undefined)
    if (mode === 'system') {
      applyTitleLogos(document, mode)
    }
  })
}
