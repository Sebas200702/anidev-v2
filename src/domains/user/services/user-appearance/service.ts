/**
 * Look of a user, for the page layout.
 *
 * @module domains/user/services/user-appearance/service
 */
import { withCache } from '@lib/cache'
import { userAppearanceCache } from '@user/cache'
import { userRepository } from '@user/repositories/user'
import { logger } from '@utils/logger-util'
import { type Appearance, buildAppearanceCss } from '@utils/theme'

export const userAppearanceService = {
  /** Reads the stored look; `undefined` when the user never chose one. */
  async getAppearance(userId: string): Promise<Appearance | undefined> {
    const { appearance } = await withCache({
      key: userAppearanceCache.key(userId),
      getCache: () => userAppearanceCache.get(userId),
      setCache: (_, value) => userAppearanceCache.set(userId, value),
      compute: async () => {
        const profile = await userRepository.getUserProfileById(userId)
        return { appearance: profile?.appearance ?? null }
      },
    })
    return appearance ?? undefined
  },

  /** CSS of the look. A failure shows the stock one, never an error page. */
  async getThemeCss(userId: string): Promise<string> {
    try {
      return buildAppearanceCss(await this.getAppearance(userId))
    } catch (error) {
      logger.warn({ err: error, userId }, 'User theme unavailable')
      return ''
    }
  },
}
