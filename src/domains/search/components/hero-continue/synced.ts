/**
 * Whether the hero may read the account's progress.
 *
 * @module domains/search/components/hero-continue/synced
 */
import { isAccountSyncOn } from '@settings/utils/sync-mode'
import { loadClientShell } from '@utils/client-session'

/** Signed in with "same on all my devices" on. */
export const canReadAccount = async (): Promise<boolean> => {
  const shell = await loadClientShell().catch(() => null)
  return Boolean(shell?.user) && isAccountSyncOn()
}
