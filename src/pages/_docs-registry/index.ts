/**
 * Every documented endpoint, grouped for the docs sidebar.
 *
 * @module pages/_docs-registry
 */
import { animeEndpoints } from './anime'
import { catalogEndpoints } from './catalog'
import { peopleEndpoints } from './people'
import { searchEndpoints } from './search'
import { systemEndpoints } from './system'
import type { RegistryEntry } from './define'

export type { RegistryEntry } from './define'

/** Registry in display order. */
export const API_REGISTRY: readonly RegistryEntry[] = [
  ...animeEndpoints,
  ...searchEndpoints,
  ...catalogEndpoints,
  ...peopleEndpoints,
  ...systemEndpoints,
]

/** Group names in first-appearance order. */
export const API_GROUPS: readonly string[] = [
  ...new Set(API_REGISTRY.map((entry) => entry.doc.group)),
]
