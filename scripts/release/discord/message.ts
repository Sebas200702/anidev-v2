/**
 * Webhook message of a release: one embed and a row of link buttons.
 *
 * @module release/discord/message
 */
import { OG_COLORS } from '@seo/constants/og-image'
import { buildDescription } from '@scripts/release/discord/description'
import type {
  LinkButton,
  Release,
  ReleaseNotes,
  WebhookPayload,
} from '@scripts/release/discord/types'

const SITE = 'https://anidev.app'
const SOURCE = 'https://github.com/Sebas200702/anidev-v2'

const button = (label: string, url: string): LinkButton => ({
  type: 2,
  style: 5,
  label,
  url,
})

/** Builds the `payload_json` for the banner attached as `filename`. */
export const buildMessage = (
  release: Release,
  notes: ReleaseNotes,
  filename: string
): WebhookPayload => {
  const title = `AniDev ${release.tagName}`
  return {
    username: 'AniDev Releases',
    avatar_url: `${SITE}/discord-avatar.png`,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        url: release.url,
        color: Number.parseInt(OG_COLORS.accent.slice(1), 16),
        description: buildDescription(notes),
        image: { url: `attachment://${filename}` },
        footer: { text: 'anidev.app' },
        timestamp: release.publishedAt,
      },
    ],
    components: [
      {
        type: 1,
        components: [
          button('Open AniDev', SITE),
          button('Release notes', release.url),
          button('Source code', SOURCE),
        ],
      },
    ],
    attachments: [{ id: 0, filename, description: title }],
  }
}
