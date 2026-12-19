/**
 * Pins the enforced Content Security Policy byte for byte.
 *
 * @module config/__tests__/security-headers-enforced-pin
 * @remarks
 * The report-only policy is derived from the same source; this guards the
 * enforced header and its `<meta>` copy from changing while it is added.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))

import {
  CONTENT_SECURITY_POLICY,
  META_CONTENT_SECURITY_POLICY,
} from '@config/security-headers'

const ENFORCED = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' data: blob: https://a.animethemes.moe https://v.animethemes.moe https://i.ytimg.com https://www.youtube.com https://cloudflareinsights.com",
  "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://static.cloudflareinsights.com",
  "frame-src 'self' https://www.youtube.com/ https://www.youtube-nocookie.com/",
  "style-src 'self' 'unsafe-inline'",
  "media-src 'self' blob: https://a.animethemes.moe https://v.animethemes.moe",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com https://discord.com https://id.twitch.tv https://github.com",
  "img-src 'self' data: blob: https://i.ytimg.com https://coffee-advanced-tern-335.mypinata.cloud https://pub-92474f7785774e91a790e086dfa6b2ef.r2.dev https://lh3.googleusercontent.com/ https://cdn.discordapp.com/ https://static-cdn.jtvnw.net/ https://avatars.githubusercontent.com/ https://anidev.app https://www.anidev.app https://www.youtube.com/",
].join('; ')

describe('enforced policy', () => {
  it('keeps its exact bytes', () => {
    expect(CONTENT_SECURITY_POLICY).toBe(ENFORCED)
  })

  it('keeps the meta copy without frame-ancestors', () => {
    expect(META_CONTENT_SECURITY_POLICY).toBe(
      ENFORCED.replace("frame-ancestors 'none'; ", '')
    )
  })
})
