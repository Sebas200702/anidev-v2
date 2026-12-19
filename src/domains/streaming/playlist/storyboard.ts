/**
 * Storyboard VTT rewriter — every sprite reference becomes a signed proxy URL.
 *
 * @module domains/streaming/playlist/storyboard
 * @remarks
 * Providers publish a WebVTT whose cues point at a sprite image with a
 * `#xywh=x,y,w,h` rectangle (`sun`: origin-relative `/a/<hash>.jpeg`; `hop`
 * and `bee`: sprite files relative to the VTT, several per episode). Sprite
 * paths are resolved against the upstream VTT URL and replaced with
 * `/api/stream/{sourceId}/{expiry}/{hmac}/sp/{sealedBlob}` that inherit the
 * request's signature, so the client never sees or reaches a provider host.
 *
 * Strict on purpose: anything that is not a plain sprite cue fails the whole
 * document (the client then keeps its hidden-video fallback) instead of
 * leaving an unrewritten provider reference in the output.
 */
import { STORYBOARD_MAX_EDGE_PX } from '@streaming/constants'
import { seal } from '@streaming/crypto'
import { streamHostNotAllowed, streamUpstreamError } from '@streaming/errors'
import { isUpstreamHostAllowed } from '@streaming/hosts'
import type { PlaylistRewriteContext } from '@streaming/types/streaming-types'

const SPRITE_CUE = /^(.+)#xywh=(\d+),(\d+),(\d+),(\d+)$/

const invalid = (reason: string) =>
  streamUpstreamError({ reason: `storyboard-${reason}` })

const toSpritePath = (
  payload: string,
  vttUrl: string,
  context: PlaylistRewriteContext
): string => {
  const match = SPRITE_CUE.exec(payload.trim())
  if (!match) throw invalid('cue-invalid')
  const [, path = '', x = '', y = '', w = '', h = ''] = match
  if (Number(w) === 0 || Number(h) === 0) throw invalid('cue-empty-rect')
  if (
    Number(x) + Number(w) > STORYBOARD_MAX_EDGE_PX ||
    Number(y) + Number(h) > STORYBOARD_MAX_EDGE_PX
  ) {
    throw invalid('sprite-too-large')
  }
  let sprite: URL
  try {
    sprite = new URL(path, vttUrl)
  } catch {
    throw invalid('sprite-unresolvable')
  }
  if (sprite.protocol !== 'https:' && sprite.protocol !== 'http:') {
    throw invalid('sprite-scheme')
  }
  if (!isUpstreamHostAllowed(sprite.hostname)) {
    throw streamHostNotAllowed({ host: sprite.hostname })
  }
  sprite.hash = ''
  const proxied = `/api/stream/${context.sourceId}/${context.expiry}/${context.hmac}/sp/${seal(sprite.toString())}`
  return `${proxied}#xywh=${x},${y},${w},${h}`
}

const rewriteCueBlock = (
  block: string,
  vttUrl: string,
  context: PlaylistRewriteContext
): string => {
  const lines = block.split('\n')
  const timing = lines.findIndex((line) => line.includes('-->'))
  if (timing < 0 || timing > 1 || lines.length !== timing + 2) {
    throw invalid('cue-invalid')
  }
  const payload = lines[timing + 1] ?? ''
  return [
    ...lines.slice(0, timing + 1),
    toSpritePath(payload, vttUrl, context),
  ].join('\n')
}

/**
 * Rewrites a provider storyboard VTT so each cue points at a signed sprite.
 *
 * @param text - Raw upstream VTT body (BOM, CRLF and NOTE blocks tolerated)
 * @param vttUrl - Upstream VTT URL, the base sprite paths resolve against
 * @param context - Signature context inherited from the storyboard request
 * @returns LF-normalized WEBVTT with only signed same-origin sprite references
 * @throws {InfraError} `STREAM_UPSTREAM_ERROR` for a document that is not a
 * storyboard or a sprite rectangle beyond the texture limit
 * @throws {DomainError} `STREAM_HOST_NOT_ALLOWED` for a sprite on an unsafe host
 */
export const rewriteStoryboardVtt = (
  text: string,
  vttUrl: string,
  context: PlaylistRewriteContext
): string => {
  const normalized = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
  if (!normalized.startsWith('WEBVTT')) throw invalid('not-webvtt')
  const [header = '', ...blocks] = normalized.split(/\n{2,}/)
  if (header.includes('-->')) throw invalid('header-invalid')
  const cues = blocks
    .filter((block) => !/^(NOTE|STYLE|REGION)\b/.test(block))
    .map((block) => rewriteCueBlock(block, vttUrl, context))
  if (cues.length === 0) throw invalid('no-cues')
  return `WEBVTT\n\n${cues.join('\n\n')}\n`
}
