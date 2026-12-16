/**
 * Indices of the k smallest values of a distance array.
 *
 * @module lib/scene-fingerprint/top-k
 */

/** Max-heap order: worse (larger distance, then larger index) on top. */
const worse = (d: ArrayLike<number>, a: number, b: number): boolean =>
  d[a] > d[b] || (d[a] === d[b] && a > b)

/** `k` smallest entries of `d` as indices, ascending (ties by index). */
export const topK = (d: ArrayLike<number>, k: number): Int32Array => {
  const size = Math.min(k, d.length)
  const heap = new Int32Array(size)
  let n = 0
  const down = (start: number) => {
    let i = start
    for (;;) {
      let w = i
      for (const c of [2 * i + 1, 2 * i + 2])
        if (c < n && worse(d, heap[c], heap[w])) w = c
      if (w === i) return
      const t = heap[i]
      heap[i] = heap[w]
      heap[w] = t
      i = w
    }
  }
  for (let i = 0; i < d.length && size > 0; i++) {
    if (n < size) {
      heap[n++] = i
      for (let j = (n >> 1) - 1; n === size && j >= 0; j--) down(j)
    } else if (worse(d, heap[0], i)) {
      heap[0] = i
      down(0)
    }
  }
  return Int32Array.from(heap.subarray(0, n)).sort(
    (a, b) => d[a] - d[b] || a - b
  )
}
