/**
 * Shapes of the Discord release announcement.
 *
 * @module release/discord/types
 */

/** Fields of `gh release view --json tagName,body,url,publishedAt`. */
export interface Release {
  tagName: string
  body: string
  url: string
  publishedAt: string
}

/** Entries of the release notes, grouped. */
export interface ReleaseNotes {
  breaking: string[]
  features: string[]
  fixes: string[]
  performance: string[]
}

export interface LinkButton {
  type: 2
  style: 5
  label: string
  url: string
}

export interface Embed {
  title: string
  url: string
  color: number
  description: string
  image: { url: string }
  footer: { text: string }
  timestamp: string
}

/** `payload_json` of the webhook execution. */
export interface WebhookPayload {
  username: string
  avatar_url: string
  allowed_mentions: { parse: [] }
  embeds: Embed[]
  components: { type: 1; components: LinkButton[] }[]
  attachments: { id: number; filename: string; description: string }[]
  flags?: never
}
