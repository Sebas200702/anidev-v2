/**
 * Look, picture and settings of a user, for the page layout.
 *
 * @module domains/user/services/user-appearance/service
 */
import { withCache } from '@lib/cache'
import { userAppearanceCache } from '@user/cache'
import type { StoredAppearance } from '@user/cache/user-appearance/cache'
import { userRepository } from '@user/repositories/user'
import { logger } from '@utils/logger-util'
import { buildAppearanceCss, type ThemeMode } from '@utils/theme'

const load = (userId: string): Promise<StoredAppearance> =>
  withCache({
    key: userAppearanceCache.key(userId),
    getCache: () => userAppearanceCache.get(userId),
    setCache: (_, value) => userAppearanceCache.set(userId, value),
    compute: async () => {
      const profile = await userRepository.getUserProfileById(userId)
      return {
        appearance: profile?.appearance ?? null,
        avatar: profile?.avatar ?? null,
        settings: profile?.settings ?? null,
      }
    },
  })

export const userAppearanceService = {
  /**
   * CSS of the chosen theme and the profile picture. A failure shows the
   * stock look, never an error page.
   */
  async getLook(userId: string): Promise<{
    themeCss: string
    themeMode?: ThemeMode
    avatar?: string
    account: App.Locals['accountSettings']
  }> {
    try {
      const { appearance, avatar, settings } = await load(userId)
      return {
        themeCss: buildAppearanceCss(appearance ?? undefined),
        themeMode: appearance?.mode,
        avatar: avatar ?? undefined,
        account: { userId, hasLook: appearance !== null, settings },
      }
    } catch (error) {
      logger.warn({ err: error, userId }, 'User look unavailable')
      return { themeCss: '', account: null }
    }
  },
}
