/**
 * Fixtures and presets of the people showcase.
 *
 * @module domains/people/showcase/fixtures
 */

const decades = (values: number[]) =>
  values.map((value, index) => ({
    label: `${1980 + index * 10}s`,
    value,
    href: `/staff/65/mamoru-miyano/roles?decade=${1980 + index * 10}s`,
  }))

export const NORMAL_DECADES = decades([12, 48, 96, 131, 212])
export const SKEWED_DECADES = decades([0, 0, 1, 2, 396])
export const SINGLE_DECADE = [{ label: '2020s', value: 7, href: '#' }]
export const EMPTY_DECADES = decades([0, 0, 0, 0, 0])

export const MANY_POSITIONS = [
  { name: 'Theme Song Performance', count: 48 },
  { name: 'Voice Actor', count: 32 },
  { name: 'Director', count: 11 },
  { name: 'Key Animation', count: 7 },
  { name: 'Original Creator', count: 2 },
  { name: 'Producer', count: 1 },
]
export const LINKED_POSITIONS = MANY_POSITIONS.map((position) => ({
  ...position,
  href: `/staff/65/mamoru-miyano/credits?position=${encodeURIComponent(position.name)}`,
}))
export const ONE_POSITION = [{ name: 'Theme Song Performance', count: 1 }]
export const LONG_POSITIONS = [
  { name: 'Insert Song Performance and Arrangement Supervision', count: 14 },
  { name: 'Assistant Chief Animation Director (Episodes 1–12)', count: 3 },
  { name: 'Superlongunbrokenpositionnamewithoutanyspacesatall', count: 1 },
]

export const json = (value: unknown) => JSON.stringify(value)
