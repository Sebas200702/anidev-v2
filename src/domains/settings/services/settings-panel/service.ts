/**
 * Data of the pages that are not a list of preferences.
 *
 * @module domains/settings/services/settings-panel/service
 */
import { accountSecurityService } from '@auth/services/account-security'
import { isEmailEnabled } from '@lib/email'
import { searchHistoryService } from '@search/services/search-history'
import type { SettingsPanel } from '@settings/catalog'
import { loadProfileStep, loadThemeSettings } from '@user/services/onboarding'

/** Most searches an account keeps, so this counts all of them. */
const ALL_SEARCHES = 100

/**
 * Loads what a panel shows.
 *
 * @returns `undefined` without a panel, or for one that needs an account
 */
export const loadPanel = async (
  kind: SettingsPanel | undefined,
  { user, session }: Pick<App.Locals, 'user' | 'session'>,
  headers: Headers
) => {
  if (kind === 'theme') {
    const props = await loadThemeSettings(user?.id)
    return { kind, props: { ...props, userId: user?.id } } as const
  }
  if (kind === 'shortcuts') return { kind } as const
  if (kind === 'data') {
    return { kind, props: { isSignedIn: Boolean(user) } } as const
  }
  if (kind === 'privacy') {
    const searches = user
      ? (await searchHistoryService.list(user.id, ALL_SEARCHES)).length
      : undefined
    return { kind, props: { searches, isSignedIn: Boolean(user) } } as const
  }
  if (!user) return
  if (kind === 'profile') {
    return { kind, props: await loadProfileStep(user) } as const
  }
  if (kind === 'security') {
    const props = {
      security: await accountSecurityService.getOverview(headers, session?.id),
      email: user.email,
      isVerified: user.emailVerified,
      canVerify: isEmailEnabled(),
    }
    return { kind, props } as const
  }
}
