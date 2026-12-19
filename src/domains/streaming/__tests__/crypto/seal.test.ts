/**
 * Unit tests for the miruro seal/unseal crypto port.
 *
 * @module domains/streaming/__tests__/crypto/seal
 * @remarks
 * Golden vectors are ported verbatim from the scraper repo
 * (`anime-scraper-v2/sidecar/tests/test_unseal.py`, commit `73b0e7c`). They were
 * produced by executing the real minified miruro bundle functions
 * (`$n`/`Qn`/`Zn`/`er` from chunk `_app/immutable/nodes/20.De5sJIaw.js`) under
 * bun with the SSR env key, plus one live-captured proxy component from the
 * deployed keeply proxy on 2026-12-08. No test touches the network.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { seal, unseal, UnsealError } = await import('@streaming/crypto')

beforeEach(() => {
  envMock.env.MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'
})

/** Real upstream URLs captured from the miruro SSR (scraper T4/T5 fixtures). */
const SUBS_URL =
  'https://echomeadow.glowmoon.top/a/49f17c664335f66a2b8e3a625d58955e14dd7d41b57570d3d508de0355b08c146.jpeg'
const MASTER_URL =
  'https://echomeadow.glowmoon.top/m/AdxaUegfVML_8Bn6O2mz15-ueT-J2_lL50obYGnQccG1YAiLHBX_cdgLk4rNImtsNVySzpzlFfRmzo1i06WFb1LgsGHblfcnQxJGzZwQOooNuvf8h3cBg9JlJO_FvnSxUKIabGye3Qa22mdWQHxp1xVET5gqPY0BSqGpdgErwfZTDH6BMnLUuRSb2xvbn_Go7kPSP7zdqYdiatNonQVajW-FPB8y2CXKoS9lDLB6xBB2sTUtA8c-m-SogGPb5MOU3cLKKadeQ7PK8RhIZf8moY03GHEPGDSBhQdZU4QMj-Wshm_gy4-uRASl4l288VDP8qcl_iqFGBY4Kg.m3u8'

/** (plaintext, sealed) — verbatim bundle goldens from the scraper sidecar tests. */
const GOLDEN_SEAL: Array<[string, string]> = [
  ['a', 'xA'],
  ['abcd', 'xC9b-A'],
  ['xxxxxxxxxxxxxxxx', '3TVA5GAqBeern4gcRl-Vxg'],
  ['xxxxxxxxxxxxxxxxx', '3TVA5GAqBeern4gcRl-Vxt0'],
  ['https://strm.cx/', 'zTlM7GtoUrCgk4IJEESVkQ'],
  ['https://ultracloud.cc/', 'zTlM7GtoUrCmi4QWX0SB0dApFv97fQ'],
  ['https://miruro.tv/', 'zTlM7GtoUrC-joIRTEjDytNi'],
  ['?a=1&b=2', 'miwFrT4wQK0'],
  ['日本語テスト🌐', 'Q9qdeoT-lTVNBHPi3aVUXSbFyAOUwg'],
  [
    SUBS_URL,
    'zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHEYgylfmNK_OXRxFcNEouIkywK_iA3Tv7l1cUACx_Ui5AoCah8Nkr759aSUQkS2o7BflypKGoZ-uPUxVFcF9XdlHkOsnIiGPg',
  ],
  [
    MASTER_URL,
    'zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHIYnn4YDMo-rSBpilyeNX8y3t3rnUoTKr-kpUwE23f4ckBDax3MCTYvbaTB3kWtP_MAXDeQA0e-7Srm1BMaaTT0T52ymEBB--pi7YCbEqX0ZQkCKpPFB-un4CDI3ZFgdjGI2nkUhUHxaS2vwtRaZjIw3VQr3sQGqaZi7orYWGb0PY1bddRMx_YqoLDNV8V39PBGmnUYCJM54WipFFZVr3nlQ9r7V8iGfiWlYcCZHOp9pMPdfJUBwjNgIXCHEhFg-HiIg_3SAEtqKmDgT1aTozK6yJWzU4zF8j-oaAmBl7f_f0GV88hPjnTkdGIJnwVnurwOXmke38QsoCIlyNuRdjz6hgL_1QZNv63gqFTbmzV7M0EYvogPxLG49S3LHt3qvr2D1DNfAgoq4KqmklpVIXT-ipBqDUnL96Ai8QIDB_V6OEdAO17PiL2oqG3JmcTptmLIAvpIA',
  ],
]

/** Live-captured from the deployed keeply proxy on 2026-12-08 (scraper T5). */
const LIVE_SEALED_URL_BLOB =
  'zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHIYnnLNTAprJCDyScKYbT24AhI-iETGfKxiZpXT3GHxOsSSv50AA6pl46zVVptssrieXTyfyQ08KqJlQhJU6OO6D8V9FNqL_uyyqkoaheu39cjTOxbFCzWi9aSFkpltMrjPlyvRwMz9qOWvhVmH7LY7HRgwyk3BfrnrrkMYXff3f96XNJtFhbX66qWIgkVmNLheGzDWWUI1pGCwyFEEpz6yQR09ygqN8XhtKkVUUOK-dE7adVMEyT6srW2CE5Q2o3xHn-xIThMpp2skQEKULTI8SZ65nIwJ-Wr36YecXSl5MkSeq5QEx_XkNfDPXJKtdzMJ0Kqcz4X9f6pxw1XTLTHkHlU6y0aS_mprMNVcX6F7ukCT9lzM0_R4oWUIGdKtcicCFz1dx8O1Z2JlUlKRazWnCdozVEZCvKJ1KQQWUna384pVaVhP0nloYqlHW4fnu-LIAvpIA'
const LIVE_UNSEALED_URL =
  'https://echomeadow.glowmoon.top/m/AW-bT3Cd9C4FYHEEpf9Admbnj3qVjzN_rblRs6DiC1dJ_tG4LngvIoynelwtN0Mr-hK8Rda-YLT0CarntpCFQIX1brtBYtFsd3_QNipqNqX8_fI9X_1exe4IIh_P2cZ7dNuDkH8MfF72ulD5T_A7uIBe3Ez5qDlILk0xJZ2SYqodgGtvQITAYeaRFlpw73TSG-9j19NKae4wYvTkBzjbZzx8VzOSHZl_B2HAbHC03YLmXbijz6kljj-N7iikYy54lw5H6fzK31OYhPLOwEka2N1bdDYmXv9EdioMsJNne-tbAh9jPQIKwmZ3Ttgn7akdm9ym4zrmUyP8sQ.m3u8'

describe('seal (miruro XOR + base64url port)', () => {
  it.each(GOLDEN_SEAL)('seals %s per the bundle golden', (text, expected) => {
    expect(seal(text)).toBe(expected)
  })

  it('reproduces the live proxy referer blob byte for byte', () => {
    expect(seal('https://strm.cx/')).toBe('zTlM7GtoUrCgk4IJEESVkQ')
  })
})

describe('unseal (miruro XOR + base64url port)', () => {
  it.each(GOLDEN_SEAL.map(([text, sealed]) => [sealed, text] as const))(
    'unseals %s per the bundle golden',
    (blob, expected) => {
      expect(unseal(blob)).toBe(expected)
    }
  )

  it('unseals the live-captured proxy component byte exactly', () => {
    expect(unseal(LIVE_SEALED_URL_BLOB)).toBe(LIVE_UNSEALED_URL)
  })

  it('round-trips every golden (unseal∘seal and seal∘unseal)', () => {
    for (const [text, sealed] of GOLDEN_SEAL) {
      expect(unseal(sealed)).toBe(text)
      expect(seal(unseal(sealed))).toBe(sealed)
    }
  })

  it('treats the empty string as identity (JS atob behavior)', () => {
    expect(unseal('')).toBe('')
  })

  it.each([
    ['A', 'cannot be valid base64'],
    ['AA=A', 'base64url alphabet'],
    ['a b', 'base64url alphabet'],
    ['ñ', 'base64url alphabet'],
    ['z_A', 'not valid UTF-8'],
  ])('raises typed UnsealError for %s', (blob, messagePart) => {
    expect(() => unseal(blob)).toThrow(UnsealError)
    expect(() => unseal(blob)).toThrow(messagePart)
  })
})

describe('seal key from env', () => {
  it('seals with the same key the scraper goldens were produced with', () => {
    expect(envMock.env.MIRURO_SEAL_KEY).toBe('a54d389c18527d9fd3e7f0643e27edbe')
    expect(seal('https://strm.cx/')).toBe('zTlM7GtoUrCgk4IJEESVkQ')
  })

  it('throws a typed infra error when the env key is malformed', () => {
    envMock.env.MIRURO_SEAL_KEY = 'nope'
    expect(() => seal('https://strm.cx/')).toThrow(/seal key/i)
  })
})
