/**
 * Error text of a refused webhook call, with the credential removed.
 *
 * @module release/discord/failure
 */

/** Characters of the response body kept in the message. */
const BODY_LENGTH = 200

/** Status and a short, redacted response body. */
export const describeFailure = async (
  url: URL,
  response: Response
): Promise<string> => {
  // A parsed webhook URL ends in `<id>/<token>`, with or without `/vN`.
  const [id, token] = url.pathname.split('/').slice(-2)
  let body = await response.text().catch(() => '')
  for (const secret of [url.href, url.pathname, token, id]) {
    if (secret) body = body.replaceAll(secret, '[redacted]')
  }
  return `Discord answered ${response.status}: ${body.slice(0, BODY_LENGTH)}`
}
