/**
 * Clean-up of the codes that sign a TV in.
 *
 * @module domains/auth/repositories/device-code
 */
import { db } from '@db/client'
import { deviceCode } from '@db/schemas/device-code'
import { lt } from 'drizzle-orm'

export const deviceCodeRepository = {
  /** Deletes the codes nobody can use any more. */
  async deleteExpired(now = new Date()): Promise<void> {
    await db.delete(deviceCode).where(lt(deviceCode.expiresAt, now))
  },
}
