/**
 * The three seasons the anime landing switches between.
 *
 * @module domains/anime/utils/season-tabs/util
 */

const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'] as const

export interface SeasonTab {
  label: string
  href: string
  isSelected: boolean
}

export interface SeasonTabs {
  tabs: SeasonTab[]
  /** The season whose titles are listed; `season` is lower case. */
  selected: {
    season: 'winter' | 'spring' | 'summer' | 'fall'
    year: number
  }
}

/**
 * @param current - Season on air now
 * @param param - The `?season=` value (`winter-2027`); unknown values are ignored
 * @returns Previous, current and next season as links, and the selected one
 */
export const getSeasonTabs = (
  current: { name: string; year: number },
  param: string | null
): SeasonTabs => {
  const index = current.year * 4 + SEASONS.indexOf(current.name as 'Fall')
  const offered = [-1, 0, 1].map((step) => {
    const at = index + step
    const name = SEASONS[at % 4]
    const year = Math.floor(at / 4)
    return { name, year, key: `${name.toLowerCase()}-${year}`, step }
  })
  const chosen = offered.find(({ key }) => key === param) ?? offered[1]
  return {
    selected: {
      season: chosen.name.toLowerCase() as SeasonTabs['selected']['season'],
      year: chosen.year,
    },
    tabs: offered.map(({ name, year, key, step }) => ({
      label: `${name} ${year}`,
      href:
        step === 0 ? '/anime#this-season' : `/anime?season=${key}#this-season`,
      isSelected: key === chosen.key,
    })),
  }
}
