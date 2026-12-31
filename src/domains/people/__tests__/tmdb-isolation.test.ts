/**
 * TMDB's terms forbid AI use and long caching: `person_tmdb` may only be
 * reached through its repository, and only for the staff and artist pages.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const SOURCE = /\.(ts|tsx|astro|mjs)$/

const walk = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.name === '__tests__' || entry.name === 'node_modules') return []
    if (entry.isDirectory()) return walk(path)
    return SOURCE.test(entry.name) ? [path] : []
  })

/** Files whose code (comment lines left out) matches. */
const users = (pattern: RegExp): string[] =>
  ['src', 'server', 'scripts']
    .flatMap(walk)
    .filter((path) =>
      readFileSync(join(root, path), 'utf8')
        .split('\n')
        .some((line) => !/^\s*(\*|\/\/|\/\*)/.test(line) && pattern.test(line))
    )
    .map((path) => relative(root, join(root, path)).replaceAll('\\', '/'))
    .sort()

describe('person_tmdb isolation', () => {
  it('has one reader of the table', () => {
    expect(
      users(
        /personTmdb\b|['"`].*\bperson_tmdb\b|schemas\/person-tmdb|'\.\/person-tmdb'/
      )
    ).toEqual([
      'src/domains/people/repositories/person-tmdb/repository.ts',
      'src/lib/db/schemas/index.ts',
      'src/lib/db/schemas/person-tmdb.ts',
    ])
  })

  it('lets only its service use the repository', () => {
    expect(users(/repositories\/person-tmdb|personTmdbRepository/)).toEqual([
      'src/domains/people/repositories/person-tmdb/repository.ts',
      'src/domains/people/services/person-tmdb/service.ts',
    ])
  })

  it('lets only the staff and artist pages use the service', () => {
    expect(users(/services\/person-tmdb|personTmdbService/)).toEqual([
      'src/domains/people/services/person-tmdb/service.ts',
      'src/pages/artist/[id]/[slug]/[...tab].astro',
      'src/pages/staff/[malId]/[slug]/[...tab].astro',
    ])
  })
})
