/**
 * What each button of the security panel asks and says.
 *
 * @module domains/settings/components/security-panel/actions
 */
import { clientText } from '@shared/i18n/translate/client'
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
        title: clientText('Unlink {name}?', { name: securityName }),
        body: clientText(
          'You can no longer sign in with {name} until you link it again.',
          { name: securityName }
        ),
        confirmLabel: clientText('Unlink'),
        tone: 'default',
      },
      done: clientText('{name} unlinked', { name: securityName }),
      failed: clientText('Could not unlink {name}', { name: securityName }),
    }
  }
  const isOne = /\/sessions\/./.test(securityAction)
  return {
    ask: isOne
      ? {
          title: clientText('Sign out of this device?'),
          body: clientText('{name} will have to sign in again.', {
            name: securityName,
          }),
          confirmLabel: clientText('Sign out'),
          tone: 'danger',
        }
      : {
          title: clientText('Sign out everywhere else?'),
          body: clientText(
            'Every other device will have to sign in again. This one stays signed in.'
          ),
          confirmLabel: clientText('Sign out'),
          tone: 'danger',
        },
    done: isOne
      ? clientText('Signed out of that device')
      : clientText('Signed out of the other devices'),
    failed: clientText('Could not sign out'),
  }
}
