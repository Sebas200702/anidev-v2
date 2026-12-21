/**
 * Client-side session shell: localStorage cache, single-flight `/api/user/me`
 * loader, theme boot, title logo sync, and header account menu hydration.
 *
 * @module shared/utils/client-session
 */
export { isRealUser } from './real-user'
export { initClientShell } from './runtime'
export {
  ACCOUNT_LOADED_EVENT,
  clearCachedShell,
  invalidateCachedShell,
  loadClientShell,
  readCachedShell,
  SHELL_STORAGE_KEY,
  updateCachedAppearance,
} from './storage'
export { applyTitleLogos } from './theme'
export type {
  ClientShellAppearance,
  ClientShellData,
  ClientShellUser,
  ClientThemeMode,
} from './types'
