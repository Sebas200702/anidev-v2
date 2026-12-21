/**
 * Confines CLI-supplied paths to the directories a dev script may touch.
 *
 * @module scripts/lib/safe-path
 */
import { homedir, tmpdir } from 'node:os'
import { isAbsolute, relative, resolve } from 'node:path'

/** Directories a script argument may point into by default. */
export const defaultBases = (): string[] => [process.cwd(), homedir(), tmpdir()]

const inside = (base: string, target: string): boolean => {
  const rel = relative(resolve(base), target)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

/**
 * Resolves `input` and returns it when it lies inside one of `bases`.
 *
 * @throws Error when the resolved path escapes every base directory.
 */
export const resolveWithin = (
  input: string,
  bases: string[] = defaultBases()
): string => {
  const target = resolve(input)
  if (bases.some((base) => inside(base, target))) return target
  throw new Error(`path escapes the allowed directories: ${input}`)
}

/** CLI form of {@link resolveWithin}: prints the reason and exits 1. */
export const cliPath = (
  input: string | undefined,
  bases?: string[]
): string => {
  if (!input) {
    console.error('missing path argument')
    process.exit(1)
  }
  try {
    return resolveWithin(input, bases)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}

/** Accepts only a plain file name (no separators or dots-only names). */
export const safeFileName = (name: string): string => {
  if (!/^[\w][\w.-]*$/.test(name) || name.includes('..'))
    throw new Error(`invalid file name: ${name}`)
  return name
}
