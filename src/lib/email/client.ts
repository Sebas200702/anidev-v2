/**
 * Outgoing email over SMTP.
 *
 * @module lib/email/client
 * @remarks
 * Optional: without `SMTP_URL` and `EMAIL_FROM`, {@link isEmailEnabled} is
 * false and the features that need it are not offered.
 */
import { createTransport, type Transporter } from 'nodemailer'
import { env } from '@config/env'

/** Someone is waiting for the answer, so a stuck server fails soon. */
const TIMEOUT_MS = 10_000

export interface EmailMessage {
  to: string
  subject: string
  html: string
  /** Same content for clients that do not show HTML. */
  text: string
}

let transporter: Transporter | undefined

const getTransporter = (): Transporter => {
  transporter ??= createTransport({
    url: env.SMTP_URL,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  })
  return transporter
}

/** Whether this deployment can send email. */
export const isEmailEnabled = (): boolean =>
  Boolean(env.SMTP_URL && env.EMAIL_FROM)

/**
 * Sends one email.
 *
 * @throws When the server cannot be reached or rejects the message
 */
export const sendEmail = async (message: EmailMessage): Promise<void> => {
  await getTransporter().sendMail({ from: env.EMAIL_FROM, ...message })
}
