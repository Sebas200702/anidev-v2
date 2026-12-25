/**
 * Announces one release: parse, apply the rule, draw, send.
 *
 * @module release/discord/run
 * @remarks Flags: `--release <file>` (JSON of `gh release view`), and
 * `--dry-run --out <dir>` to write the banner and payload without sending.
 */
import { isAnnounceable } from '@scripts/release/discord/announce-rule'
import { bannerCard, renderBanner } from '@scripts/release/discord/banner'
import { writeDryRun } from '@scripts/release/discord/dry-run'
import { buildMessage } from '@scripts/release/discord/message'
import { parseReleaseNotes } from '@scripts/release/discord/notes'
import { readRelease } from '@scripts/release/discord/release-file'
import {
  type SenderDeps,
  sendAnnouncement,
} from '@scripts/release/discord/sender'
import { parseWebhookUrl } from '@scripts/release/discord/webhook'

export interface RunDeps extends SenderDeps {
  log: (line: string) => void
  render?: typeof renderBanner
}

const option = (args: string[], name: string): string | undefined => {
  const at = args.indexOf(name)
  return at >= 0 ? args[at + 1] : undefined
}

const announce = async (
  args: string[],
  env: Record<string, string | undefined>,
  deps: RunDeps
): Promise<number> => {
  const input = option(args, '--release')
  if (!input) throw new Error('Missing --release <file>')
  const out = option(args, '--out')
  const dryRun = args.includes('--dry-run')
  if (dryRun && !out) throw new Error('--dry-run needs --out <dir>')

  const release = readRelease(input)
  const notes = parseReleaseNotes(release.body)
  if (!isAnnounceable(notes)) {
    deps.log(
      `${release.tagName} has no features or breaking changes: not announced`
    )
    return 0
  }
  const secret = env.DISCORD_RELEASE_WEBHOOK_URL
  if (!dryRun && !secret) {
    deps.log('DISCORD_RELEASE_WEBHOOK_URL is not set: nothing sent')
    return 0
  }
  const webhook = dryRun ? null : parseWebhookUrl(secret ?? '')
  if (!dryRun && !webhook) {
    throw new Error('DISCORD_RELEASE_WEBHOOK_URL is not a Discord webhook URL')
  }

  const filename = `anidev-${release.tagName}.png`
  const render = deps.render ?? renderBanner
  const file = await render(bannerCard(release, notes))
  const payload = buildMessage(release, notes, filename)
  if (!webhook) {
    writeDryRun(out ?? '', { payload, file, filename })
    deps.log(`Dry run: banner and payload of ${release.tagName} in ${out}`)
    return 0
  }
  await sendAnnouncement(webhook, { payload, file, filename }, deps)
  deps.log(`Announced ${release.tagName}`)
  return 0
}

/** Exit code of the command; failures are logged, never thrown. */
export const run = async (
  args: string[],
  env: Record<string, string | undefined>,
  deps: RunDeps
): Promise<number> => {
  try {
    return await announce(args, env, deps)
  } catch (error) {
    deps.log(error instanceof Error ? error.message : 'Unknown error')
    return 1
  }
}
