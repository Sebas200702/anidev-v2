/**
 * Unit tests for the keeply proxy URL builder/parser port.
 *
 * @module domains/streaming/__tests__/crypto/proxy-url
 * @remarks
 * Goldens ported verbatim from `anime-scraper-v2/sidecar/tests/test_unseal.py`
 * (bundle functions `nr` at offset 26040 and `ar` at offset 26293 of
 * `nodes/20.De5sJIaw.js`). The anidev kind vocabulary is `pl` (HLS playlist),
 * `seg` (segment/key) and `vtt` (subtitle/thumbnail sprite); it maps to the
 * bundle suffixes `/pl.m3u8`, `/seg.jpg`, `/sub.vtt`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { buildProxyUrl, parseProxyPath } = await import('@streaming/crypto')

beforeEach(() => {
  envMock.env.MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'
})

const SUBS_URL =
  'https://echomeadow.glowmoon.top/a/49f17c664335f66a2b8e3a625d58955e14dd7d41b57570d3d508de0355b08c146.jpeg'
const SUBS_SEALED =
  'zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHEYgylfmNK_OXRxFcNEouIkywK_iA3Tv7l1cUACx_Ui5AoCah8Nkr759aSUQkS2o7BflypKGoZ-uPUxVFcF9XdlHkOsnIiGPg'
const MASTER_URL =
  'https://echomeadow.glowmoon.top/m/AdxaUegfVML_8Bn6O2mz15-ueT-J2_lL50obYGnQccG1YAiLHBX_cdgLk4rNImtsNVySzpzlFfRmzo1i06WFb1LgsGHblfcnQxJGzZwQOooNuvf8h3cBg9JlJO_FvnSxUKIabGye3Qa22mdWQHxp1xVET5gqPY0BSqGpdgErwfZTDH6BMnLUuRSb2xvbn_Go7kPSP7zdqYdiatNonQVajW-FPB8y2CXKoS9lDLB6xBB2sTUtA8c-m-SogGPb5MOU3cLKKadeQ7PK8RhIZf8moY03GHEPGDSBhQdZU4QMj-Wshm_gy4-uRASl4l288VDP8qcl_iqFGBY4Kg.m3u8'
const MASTER_SEALED =
  'zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHIYnn4YDMo-rSBpilyeNX8y3t3rnUoTKr-kpUwE23f4ckBDax3MCTYvbaTB3kWtP_MAXDeQA0e-7Srm1BMaaTT0T52ymEBB--pi7YCbEqX0ZQkCKpPFB-un4CDI3ZFgdjGI2nkUhUHxaS2vwtRaZjIw3VQr3sQGqaZi7orYWGb0PY1bddRMx_YqoLDNV8V39PBGmnUYCJM54WipFFZVr3nlQ9r7V8iGfiWlYcCZHOp9pMPdfJUBwjNgIXCHEhFg-HiIg_3SAEtqKmDgT1aTozK6yJWzU4zF8j-oaAmBl7f_f0GV88hPjnTkdGIJnwVnurwOXmke38QsoCIlyNuRdjz6hgL_1QZNv63gqFTbmzV7M0EYvogPxLG49S3LHt3qvr2D1DNfAgoq4KqmklpVIXT-ipBqDUnL96Ai8QIDB_V6OEdAO17PiL2oqG3JmcTptmLIAvpIA'
const STRM_REFERER_SEALED = 'zTlM7GtoUrCgk4IJEESVkQ'
const ULTRACLOUD_REFERER_SEALED = 'zTlM7GtoUrCmi4QWX0SB0dApFv97fQ'

/** Verbatim `nr` goldens: `<proxy><sealed-url>[~<sealed-referer>][~][~anon]<suffix>`. */
const GOLDEN_PROXY_URLS: Record<string, string> = {
  pl_with_referer: `https://s1.keeply.top/${MASTER_SEALED}~${STRM_REFERER_SEALED}/pl.m3u8`,
  vtt_with_referer: `https://s1.keeply.top/${SUBS_SEALED}~${ULTRACLOUD_REFERER_SEALED}/sub.vtt`,
  vtt_no_referer: `https://s1.keeply.top/${SUBS_SEALED}/sub.vtt`,
}

describe('buildProxyUrl (bundle `nr` port)', () => {
  it('builds the master playlist proxy URL with the sealed referer', () => {
    expect(buildProxyUrl('pl', MASTER_URL, 'https://strm.cx/')).toBe(
      GOLDEN_PROXY_URLS.pl_with_referer
    )
  })

  it('builds the subtitle proxy URL with an ultracloud referer', () => {
    expect(buildProxyUrl('vtt', SUBS_URL, 'https://ultracloud.cc/')).toBe(
      GOLDEN_PROXY_URLS.vtt_with_referer
    )
  })

  it('omits the referer part when none is given', () => {
    expect(buildProxyUrl('vtt', SUBS_URL)).toBe(
      GOLDEN_PROXY_URLS.vtt_no_referer
    )
  })

  it('supports the bundle rotate flag (`~anon`)', () => {
    expect(
      buildProxyUrl('pl', MASTER_URL, 'https://strm.cx/', { rotate: true })
    ).toBe(
      `https://s1.keeply.top/${MASTER_SEALED}~${STRM_REFERER_SEALED}~anon/pl.m3u8`
    )
  })

  it('passes data: and blob: URLs through untouched', () => {
    expect(buildProxyUrl('vtt', 'data:text/vtt;base64,V0VCVlRU')).toBe(
      'data:text/vtt;base64,V0VCVlRU'
    )
    expect(
      buildProxyUrl('pl', 'blob:https://strm.cx/x', 'https://strm.cx/')
    ).toBe('blob:https://strm.cx/x')
  })

  it('routes through the s2 mirror when asked (serve-time fallback)', () => {
    expect(
      buildProxyUrl('pl', MASTER_URL, 'https://strm.cx/', {
        proxy: 'https://s2.keeply.top/',
      })
    ).toBe(
      `https://s2.keeply.top/${MASTER_SEALED}~${STRM_REFERER_SEALED}/pl.m3u8`
    )
  })

  it('rejects unknown kinds with a typed domain error', () => {
    expect(() =>
      buildProxyUrl('mp4' as never, 'https://example.com/v.mp4')
    ).toThrow(/unknown/i)
  })
})

describe('parseProxyPath (bundle `ar` port)', () => {
  it('unseals a proxy-routed subtitle URL back to its upstream target', () => {
    expect(parseProxyPath(GOLDEN_PROXY_URLS.vtt_with_referer)).toBe(SUBS_URL)
  })

  it('parses the live-captured master playlist line', () => {
    const capturedLine = `https://s1.keeply.top/zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHIYnnLNTAprJCDyScKYbT24AhI-iETGfKxiZpXT3GHxOsSSv50AA6pl46zVVptssrieXTyfyQ08KqJlQhJU6OO6D8V9FNqL_uyyqkoaheu39cjTOxbFCzWi9aSFkpltMrjPlyvRwMz9qOWvhVmH7LY7HRgwyk3BfrnrrkMYXff3f96XNJtFhbX66qWIgkVmNLheGzDWWUI1pGCwyFEEpz6yQR09ygqN8XhtKkVUUOK-dE7adVMEyT6srW2CE5Q2o3xHn-xIThMpp2skQEKULTI8SZ65nIwJ-Wr36YecXSl5MkSeq5QEx_XkNfDPXJKtdzMJ0Kqcz4X9f6pxw1XTLTHkHlU6y0aS_mprMNVcX6F7ukCT9lzM0_R4oWUIGdKtcicCFz1dx8O1Z2JlUlKRazWnCdozVEZCvKJ1KQQWUna384pVaVhP0nloYqlHW4fnu-LIAvpIA~${STRM_REFERER_SEALED}/pl.m3u8`
    expect(parseProxyPath(capturedLine)).toBe(
      'https://echomeadow.glowmoon.top/m/AW-bT3Cd9C4FYHEEpf9Admbnj3qVjzN_rblRs6DiC1dJ_tG4LngvIoynelwtN0Mr-hK8Rda-YLT0CarntpCFQIX1brtBYtFsd3_QNipqNqX8_fI9X_1exe4IIh_P2cZ7dNuDkH8MfF72ulD5T_A7uIBe3Ez5qDlILk0xJZ2SYqodgGtvQITAYeaRFlpw73TSG-9j19NKae4wYvTkBzjbZzx8VzOSHZl_B2HAbHC03YLmXbijz6kljj-N7iikYy54lw5H6fzK31OYhPLOwEka2N1bdDYmXv9EdioMsJNne-tbAh9jPQIKwmZ3Ttgn7akdm9ym4zrmUyP8sQ.m3u8'
    )
  })

  it('returns non-proxy URLs unchanged (bundle early return)', () => {
    expect(parseProxyPath('https://other.example/abc/pl.m3u8')).toBe(
      'https://other.example/abc/pl.m3u8'
    )
  })

  it('decodes the URI-encoded plaintext variant the bundle special-cases', () => {
    const encoded =
      'https%3a%2f%2fechomeadow.glowmoon.top%2fa%2f49f17c664335f66a2b8e3a625d58955e14dd7d41b57570d3d508de0355b08c146.jpeg'
    expect(parseProxyPath(`https://s1.keeply.top/${encoded}/sub.vtt`)).toBe(
      SUBS_URL
    )
  })

  it('round-trips every built URL back to its upstream', () => {
    for (const referer of [
      undefined,
      'https://strm.cx/',
      'https://ultracloud.cc/',
    ]) {
      expect(parseProxyPath(buildProxyUrl('vtt', SUBS_URL, referer))).toBe(
        SUBS_URL
      )
      expect(parseProxyPath(buildProxyUrl('pl', MASTER_URL, referer))).toBe(
        MASTER_URL
      )
    }
  })

  it('returns the input unchanged when the sealed blob is corrupt', () => {
    expect(parseProxyPath('https://s1.keeply.top/!!!!/pl.m3u8')).toBe(
      'https://s1.keeply.top/!!!!/pl.m3u8'
    )
  })
})
