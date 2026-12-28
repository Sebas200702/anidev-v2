/**
 * Picks the content coding a client accepts.
 *
 * @module server/content-encoding
 */

export type Encoding = 'br' | 'gzip'

/** `name;q=0.5` entries of `Accept-Encoding`, as `name → q`. */
const parseWeights = (header: string) =>
  new Map(
    header.split(',').map((entry) => {
      const [name = '', ...params] = entry.trim().toLowerCase().split(';')
      const q = params.find((param) => param.trim().startsWith('q='))
      return [name.trim(), q ? Number(q.trim().slice(2)) || 0 : 1]
    })
  )

/**
 * The coding to answer with, `br` on a tie.
 *
 * @param header - The `Accept-Encoding` request header
 * @returns `undefined` when the plain body must be sent
 */
export const negotiateEncoding = (
  header: string | null
): Encoding | undefined => {
  if (!header) return undefined
  const weights = parseWeights(header)
  const weightOf = (name: Encoding) =>
    weights.get(name) ?? weights.get('*') ?? 0
  const br = weightOf('br')
  const gzip = weightOf('gzip')
  if (br > 0 && br >= gzip) return 'br'
  return gzip > 0 ? 'gzip' : undefined
}
