/**
 * @module lib/email/template/types
 */

/** Short fact with an icon, such as how long a code lasts. */
export interface EmailChip {
  icon: 'clock' | 'once'
  text: string
}

/** What changes from one system email to another. */
export interface EmailContent {
  subject: string
  /** Line that inboxes show after the subject. */
  preheader: string
  /** Picture in `public/email/` across the top of the card. */
  image: string
  title: string
  /** HTML made by the functions of `./blocks`, in order. */
  blocks: string[]
  /** What to do when the reader did not expect this email. */
  safetyNote: string
}
