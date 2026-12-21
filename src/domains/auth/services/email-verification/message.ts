/**
 * Email that carries a verification code.
 *
 * @module domains/auth/services/email-verification/message
 */
import type { EmailMessage } from '@lib/email'
import { chips, codeBlock, paragraph, renderEmail } from '@lib/email/template'

const INSTRUCTION = 'Enter this code on AniDev to finish creating your account.'
const SAFETY_NOTE =
  'If you did not create an account, ignore this email. Never share this code: AniDev will not ask you for it.'

/**
 * Builds the message. The code goes in the subject too, so it can be read
 * from the notification.
 */
export const buildCodeEmail = (
  to: string,
  code: string,
  minutes: number
): EmailMessage => {
  const subject = `${code} is your AniDev code`
  const duration = `Works for ${minutes} minutes`
  return {
    to,
    subject,
    text: [INSTRUCTION, code, `${duration}.`, SAFETY_NOTE].join('\n\n'),
    html: renderEmail({
      subject,
      preheader: `${INSTRUCTION} ${duration}.`,
      image: 'letters.jpg',
      title: 'Confirm your email',
      blocks: [
        paragraph(INSTRUCTION),
        codeBlock(code),
        chips([
          { icon: 'clock', text: duration },
          { icon: 'once', text: 'One use' },
        ]),
      ],
      safetyNote: SAFETY_NOTE,
    }),
  }
}
