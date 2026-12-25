/**
 * What each button of the security panel asks and says.
 *
 * @module domains/settings/components/security-panel/actions
 */
import type { ConfirmOptions } from '@components/confirm'

interface SecurityAction {
  ask: ConfirmOptions
  done: string
  failed: string
}

export const describeAction = (button: HTMLElement): SecurityAction => {
  const { securityAction = '', securityName = '' } = button.dataset
  if (securityAction.includes('/link/')) {
    return {
      ask: {
        title: `Unlink ${securityName}?`,
        body: `You can no longer sign in with ${securityName} until you link it again.`,
        confirmLabel: 'Unlink',
        tone: 'default',
      },
      done: `${securityName} unlinked`,
      failed: `Could not unlink ${securityName}`,
    }
  }
  const isOne = /\/sessions\/./.test(securityAction)
  return {
    ask: isOne
      ? {
          title: 'Sign out of this device?',
          body: `${securityName} will have to sign in again.`,
          confirmLabel: 'Sign out',
          tone: 'danger',
        }
      : {
          title: 'Sign out everywhere else?',
          body: 'Every other device will have to sign in again. This one stays signed in.',
          confirmLabel: 'Sign out',
          tone: 'danger',
        },
    done: isOne
      ? 'Signed out of that device'
      : 'Signed out of the other devices',
    failed: 'Could not sign out',
  }
}
