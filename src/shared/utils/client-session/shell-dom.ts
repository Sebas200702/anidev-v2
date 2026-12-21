/**
 * DOM side of clearing the client shell: theme style, theme mode dataset and
 * the session hint cookie.
 *
 * @module shared/utils/client-session/shell-dom
 */
import { SESSION_HINT_COOKIE } from './session-hint'

const THEME_STYLE_ID = 'user-theme'

/** Removes `#user-theme`, `dataset.themeMode` and the session hint cookie. */
export const clearShellDom = (): void => {
  if (typeof document !== 'undefined') {
    document.getElementById(THEME_STYLE_ID)?.remove()
    delete document.documentElement.dataset.themeMode
    try {
      // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
      document.cookie = `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    } catch {
      // Ignore cookie write errors in restricted contexts.
    }
  }
}
