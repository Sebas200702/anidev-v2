/**
 * Miruro seal/unseal — XOR repeating key + unpadded base64url.
 *
 * @module domains/streaming/crypto/seal
 * @remarks
 * TS port of the scraper's `sidecar/app/unseal.py` (commit `73b0e7c`), itself
 * reverse-engineered from the miruro bundle chunk
 * `_app/immutable/nodes/20.De5sJIaw.js` (`$n`/`Qn`/`Zn` seal at offsets
 * 25596–25786, `er` unseal at 25786). The seal is obfuscation, not encryption:
 * miruro serves the key publicly in its SSR (`PUBLIC_PROXY_OBF_KEY`), so the
 * key lives in env (`MIRURO_SEAL_KEY`, overridable for rotation) with the
 * captured 2026-12-08 default. Validated byte-for-byte against the scraper
 * goldens (`sidecar/tests/test_unseal.py`) — see `__tests__/crypto/seal.test.ts`.
 *
 * One deliberate divergence, carried over from the scraper: the bundle's `er`
 * decodes with a non-strict TextDecoder (invalid UTF-8 becomes U+FFFD); here a
 * blob that is not valid sealed material raises {@linkcode UnsealError}
 * instead, because a silently mangled upstream URL would fail downstream
 * anyway. The set of accepted inputs is identical.
 */
import { env } from '@config/env'
import { streamSealKeyInvalid } from '@streaming/errors'

const B64URL_ALPHABET = /^[A-Za-z0-9_-]*$/

/** Raised when a blob is not valid sealed material (bad base64url or payload not valid UTF-8). */
export class UnsealError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnsealError'
  }
}

/**
 * Key bytes — port of the bundle's `zn` (hex string → 16 bytes).
 *
 * @throws {InfraError} `STREAM_SEAL_KEY_INVALID` when the env value is not 32
 * hex chars (unreachable in normal deploys: `env.ts` validates the same shape
 * at import and fails fast).
 */
const sealKeyBytes = (): Uint8Array => {
  const hex = env.MIRURO_SEAL_KEY
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) throw streamSealKeyInvalid()
  const pairs = hex.match(/.{2}/g)
  if (!pairs) throw streamSealKeyInvalid()
  return Uint8Array.from(pairs.map((pair) => Number.parseInt(pair, 16)))
}

/** Repeating-key XOR, port of the loops in `Qn`/`er`. */
const xorWithSealKey = (data: Uint8Array): Uint8Array => {
  const key = sealKeyBytes()
  const output = new Uint8Array(data.length)
  for (let index = 0; index < data.length; index += 1) {
    output[index] = data[index] ^ key[index % key.length]
  }
  return output
}

/**
 * Seals plaintext: XOR with the repeating key, then unpadded base64url —
 * port of the bundle's `$n`/`Qn`/`Zn`.
 *
 * @param text - Plaintext (an upstream URL, a referer, …)
 * @returns The sealed blob, safe for URL path embedding
 *
 * @example
 * ```typescript
 * seal('https://strm.cx/') // 'zTlM7GtoUrCgk4IJEESVkQ' (live proxy golden)
 * ```
 */
export const seal = (text: string): string => {
  const sealed = xorWithSealKey(new TextEncoder().encode(text))
  let binary = ''
  for (const byte of sealed) binary += String.fromCodePoint(byte)
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

/**
 * Unseals a blob: base64url decode, XOR with the repeating key, strict UTF-8
 * decode — port of the bundle's `er`.
 *
 * @param blob - Sealed material (base64url alphabet only)
 * @returns The plaintext
 * @throws {UnsealError} When the blob contains characters outside the
 * base64url alphabet, its length cannot be valid base64, decoding fails, or
 * the payload is not valid UTF-8. The empty string is identity (JS `atob('')`).
 *
 * @example
 * ```typescript
 * unseal('zTlM7GtoUrCgk4IJEESVkQ') // 'https://strm.cx/'
 * ```
 */
export const unseal = (blob: string): string => {
  if (!B64URL_ALPHABET.test(blob)) {
    throw new UnsealError(
      'blob contains characters outside the base64url alphabet'
    )
  }
  if (blob.length % 4 === 1) {
    throw new UnsealError(`blob length ${blob.length} cannot be valid base64`)
  }
  let bytes: Uint8Array
  try {
    const standard = blob.replaceAll('-', '+').replaceAll('_', '/')
    const padded = standard + '='.repeat((4 - (blob.length % 4)) % 4)
    bytes = Uint8Array.from(atob(padded), (char) => char.codePointAt(0) ?? 0)
  } catch {
    throw new UnsealError(`invalid base64url blob: ${blob.slice(0, 8)}…`)
  }
  const unsealed = xorWithSealKey(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(unsealed)
  } catch {
    throw new UnsealError('unsealed payload is not valid UTF-8')
  }
}
