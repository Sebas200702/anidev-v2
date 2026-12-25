/**
 * Validation of the webhook URL, which is a credential: never log it.
 *
 * @module release/discord/webhook
 */

const HOSTS = new Set(['discord.com', 'discordapp.com'])
/** `/api[/vN]/webhooks/<id>/<token>`, then an optional service suffix. */
const PATH = /^(\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+)(\/github|\/slack)?\/?$/

/**
 * The URL when it is an https Discord webhook, else `null`.
 *
 * @remarks A `/github` or `/slack` suffix, a likely paste mistake, is removed
 * together with the query and hash meant for that endpoint.
 */
export const parseWebhookUrl = (raw: string): URL | null => {
  const url = URL.parse(raw)
  if (
    url?.protocol !== 'https:' ||
    !HOSTS.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password
  ) {
    return null
  }
  const [, path, suffix] = PATH.exec(url.pathname) ?? []
  if (!path) return null
  url.pathname = path
  if (suffix) {
    url.search = ''
    url.hash = ''
  }
  return url
}
