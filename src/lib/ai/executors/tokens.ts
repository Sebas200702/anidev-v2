/**
 * @module lib/ai/executors/tokens
 */

/** Lower than the usual, so the estimate errs high in any language. */
const BYTES_PER_TOKEN = 3

export const tokensOf = (text: string): number =>
  Math.ceil(Buffer.byteLength(text) / BYTES_PER_TOKEN)
