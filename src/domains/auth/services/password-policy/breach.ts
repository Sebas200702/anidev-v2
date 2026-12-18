/**
 * Looks a password up in Have I Been Pwned.
 *
 * @module domains/auth/services/password-policy/breach
 * @remarks
 * Only the first five characters of its SHA-1 leave the server; the list of
 * endings that comes back is compared here.
 * @see https://haveibeenpwned.com/API/v3#PwnedPasswords
 */
import { createHash } from 'node:crypto'
import { logger } from '@utils/logger-util'

const RANGE_URL = 'https://api.pwnedpasswords.com/range'
const TIMEOUT_MS = 3000
const PREFIX_LENGTH = 5

/**
 * Whether the password is in a known breach.
 *
 * @returns `false` too when the service does not answer: registration must
 * not depend on it
 */
export const isBreachedPassword = async (
  password: string
): Promise<boolean> => {
  // The range API is indexed by SHA-1 and only its first characters leave
  // the server; nothing is stored or signed with it.
  const hash = createHash('sha1').update(password).digest('hex').toUpperCase() // NOSONAR
  try {
    const response = await fetch(
      `${RANGE_URL}/${hash.slice(0, PREFIX_LENGTH)}`,
      {
        headers: { 'Add-Padding': 'true' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const suffix = hash.slice(PREFIX_LENGTH)
    const lines = (await response.text()).split('\n')
    // Padding rows carry a count of 0.
    return lines.some((line) => {
      const [ending, count] = line.trim().split(':')
      return ending === suffix && count !== '0'
    })
  } catch (error) {
    logger.warn({ err: error }, 'Breached password check skipped')
    return false
  }
}
