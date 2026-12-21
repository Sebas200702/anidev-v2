/**
 * 64-bit helpers: Postgres `bigint` is signed, hashes are unsigned.
 *
 * @module lib/image-hash/int64
 */

/** Maps an unsigned 64-bit value to the signed range stored in Postgres. */
export const toSignedInt64 = (u: bigint): bigint => BigInt.asIntN(64, u)

/** Maps a signed 64-bit value back to its unsigned representation. */
export const fromSignedInt64 = (s: bigint): bigint => BigInt.asUintN(64, s)

/** Hamming distance (popcount of XOR over 64 bits); signed or unsigned inputs. */
export const hammingDistance = (a: bigint, b: bigint): number => {
  let diff = BigInt.asUintN(64, a ^ b)
  let count = 0
  while (diff > 0n) {
    count += Number(diff & 1n)
    diff >>= 1n
  }
  return count
}
