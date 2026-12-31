/**
 * The one lookup of what a news names in our catalog, by its whole name, with
 * the catalog tools.
 *
 * @module domains/news/services/subject-lookup/service
 */
import { findCharacters } from './characters'
import { findPeople } from './people'
import type {
  CharacterMatch,
  CharacterQuery,
  SubjectMatch,
  SubjectQuery,
} from './types'
import { findWorks } from './works'

/**
 * @returns Every whole-name match, never a part of one. One `sure` entry may
 * be linked; several people are all `possible`: the sources must say which.
 * @example
 * ```typescript
 * await findSubject({ name: 'Hideshi Hino', kind: 'person',
 *   hints: { died: '2026-12-21', age: 80 } })
 * ```
 */
export function findSubject(query: CharacterQuery): Promise<CharacterMatch[]>
export function findSubject(query: SubjectQuery): Promise<SubjectMatch[]>
export async function findSubject(
  query: SubjectQuery | CharacterQuery
): Promise<(SubjectMatch | CharacterMatch)[]> {
  if (query.kind === 'character') return findCharacters(query)
  const { kind } = query
  if (kind === 'person') return findPeople(query)
  if (kind) return findWorks(query)
  const all = await Promise.all([findPeople(query), findWorks(query)])
  return all.flat()
}
