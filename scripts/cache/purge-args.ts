/**
 * Argument parsing and safety guards of `purge-prefix.ts`.
 *
 * @module scripts/cache/purge-args
 */

/** Shortest prefix accepted: stops `a:` or `anime` from matching a namespace. */
export const MIN_PREFIX_LENGTH = 8

/** Parsed command line of the purge script. */
export interface PurgeArgs {
  prefix: string
  /** `true` only with `--yes`; otherwise the run only counts keys. */
  confirmed: boolean
}

const GLOB_CHARS = /[*?[\]\\]/

const readPrefix = (argv: readonly string[]): string | undefined => {
  const inline = argv.find((arg) => arg.startsWith('--prefix='))
  if (inline) return inline.slice('--prefix='.length)
  const at = argv.indexOf('--prefix')
  return at === -1 ? undefined : argv[at + 1]
}

/**
 * Validates the command line.
 *
 * @throws Error with an actionable message when `--prefix` is missing, empty,
 * shorter than {@link MIN_PREFIX_LENGTH}, has no `:` namespace separator or
 * carries glob characters (the script appends its own `*`).
 */
export const parsePurgeArgs = (argv: readonly string[]): PurgeArgs => {
  const prefix = readPrefix(argv)?.trim()
  if (!prefix || prefix.startsWith('--')) {
    throw new Error('--prefix <key prefix> is required')
  }
  if (prefix.length < MIN_PREFIX_LENGTH) {
    throw new Error(
      `prefix "${prefix}" is too short (min ${MIN_PREFIX_LENGTH} chars)`
    )
  }
  if (!prefix.includes(':')) {
    throw new Error(`prefix "${prefix}" must contain a ":" namespace`)
  }
  if (GLOB_CHARS.test(prefix)) {
    throw new Error(
      String.raw`prefix must not contain glob characters (* ? [ ] \)`
    )
  }
  return { prefix, confirmed: argv.includes('--yes') }
}
