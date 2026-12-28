import { describe, expect, it } from 'vitest'
import {
  catalogSections,
  illustrate,
  type IllustratedStory,
} from '@news/utils/illustrate'
import type { CatalogContext } from '@news/utils/story-input'

const season = (title: string, from: string | null = null) => ({
  title,
  from,
  episodes: null,
})

const context = (over: Partial<CatalogContext> = {}): CatalogContext => ({
  name: 'Ruri Dragon',
  format: 'TV',
  studios: [],
  source: 'Manga',
  sourceTitle: null,
  genres: [],
  themes: [],
  demographics: [],
  previous: [],
  announced: null,
  cast: [{ character: 'Ruri Aoki', actor: 'Chiaki Omigawa' }],
  staff: [{ role: 'Director', name: 'Takuya Yamamura' }],
  synopsis: 'A girl wakes up with horns. (Source: Publisher)',
  holds: {
    status: 'upcoming',
    titles: ['Ruri Dragon'],
    cast: [],
    songs: [{ song: 'Spark', artist: 'Ami', slot: 'opening' }],
    trailerId: null,
  },
  ...over,
})

const story = (
  events: IllustratedStory['events'],
  over: Partial<IllustratedStory> = {}
): IllustratedStory => ({
  events,
  relation: null,
  claims: [],
  dates: [],
  ...over,
})

const sections = (news: IllustratedStory, of = context()) =>
  illustrate([], news, of).map((b) => b.type === 'catalog' && b.section)

const claim = (kind: 'cast' | 'staff', text: string) => ({
  kind,
  text,
  novelty: 'new' as const,
  outlets: [],
})

describe('illustrate', () => {
  it.each([
    ['premiere', ['synopsis', 'cast', 'staff', 'songs']],
    ['new-anime', ['synopsis', 'cast', 'staff', 'songs']],
    ['cast', ['cast', 'staff', 'songs']],
    ['staff', ['staff', 'cast', 'songs']],
    ['music', ['songs', 'cast', 'staff']],
    ['trailer', ['cast', 'staff', 'songs']],
  ] as const)('adds what fits %s news', (event, expected) => {
    expect(sections(story([event]))).toEqual(expected)
  })

  it('adds the seasons of a sequel', () => {
    const of = context({
      previous: [season('One')],
      announced: season('Two'),
    })
    expect(sections(story(['new-season']), of)).toEqual([
      'synopsis',
      'seasons',
      'cast',
      'staff',
      'songs',
    ])
  })

  it.each([
    ['of the season it has', '2', ['Tin Moon Season 2'], true],
    ['of another season', '2', ['Tin Moon Season 1'], false],
    ['of an unnumbered first one', '2', ['Tin Moon'], false],
    ['of the first, unnumbered', '1', ['Tin Moon'], true],
  ])('shows people and songs only %s', (_, number, titles, isShown) => {
    const { holds } = context()
    const of = context({ holds: { ...holds, status: 'finished', titles } })
    const news = story(['trailer'], { season: number })
    expect(sections(news, of)).toEqual(
      isShown ? ['cast', 'staff', 'songs'] : []
    )
  })

  it('never passes off the last season as the one announced', () => {
    const { holds } = context()
    const of = context({ holds: { ...holds, status: 'finished' } })
    expect(sections(story(['new-season']), of)).toEqual(['synopsis'])
  })

  it('adds none the entry holds no data for', () => {
    const bare = context({
      synopsis: 'No synopsis yet.',
      cast: [],
      staff: [],
      holds: { ...context().holds, songs: [] },
    })
    expect(sections(story(['premiere', 'cast', 'new-season']), bare)).toEqual(
      []
    )
    expect(illustrate([], story(['premiere']), null)).toEqual([])
  })

  it('never lists a cast or staff the news contradicts', () => {
    const recast = story(['cast'], {
      claims: [claim('cast', 'Ruri Aoki: Other Voice')],
    })
    const director = story(['staff'], {
      claims: [claim('staff', 'Director: Somebody Else')],
    })
    expect(sections(recast)).not.toContain('cast')
    expect(sections(director)).not.toContain('staff')
    expect(
      sections(
        story(['cast'], {
          claims: [claim('cast', 'Ruri Aoki: Omigawa Chiaki')],
        })
      )
    ).toContain('cast')
  })

  it('reads known credits and names written the other way round', () => {
    const of = context({
      cast: [{ character: 'Aoki, Ruri', actor: 'Horie, Shun' }],
    })
    const known = {
      ...claim('cast', 'Ruri Aoki: Chiaki Omigawa'),
      novelty: 'background' as const,
    }
    expect(sections(story(['cast'], { claims: [known] }), of)).not.toContain(
      'cast'
    )
  })

  it('never lists another song in the slot of the news', () => {
    const song = (name: string) => ({
      kind: 'song' as const,
      song: { song: name, artist: 'Ami', slot: 'opening' },
      novelty: 'new' as const,
      outlets: [],
    })
    expect(
      sections(story(['music'], { claims: [song('Flare')] }))
    ).not.toContain('songs')
    expect(sections(story(['music'], { claims: [song('Spark')] }))).toContain(
      'songs'
    )
  })

  it('never lists seasons dated otherwise than the news', () => {
    const of = context({
      synopsis: null,
      previous: [season('One')],
      announced: season('Two', '2027-04-05'),
    })
    const dated = (value: string) =>
      story(['new-season'], {
        dates: [{ role: 'premiere', value, subject: 'Two' }],
      })
    expect(sections(dated('2027-10-01'), of)).not.toContain('seasons')
    expect(sections(dated('2027-spring'), of)).toContain('seasons')
  })

  it('adds no people to an obituary', () => {
    expect(sections(story(['death', 'cast', 'staff', 'music']))).toEqual([])
  })

  it('takes any catalog voice of a character as the same news', () => {
    const cast = (actor: string) =>
      sections(
        story(['cast'], {
          claims: [
            {
              kind: 'cast',
              novelty: 'unknown',
              text: `Ruri Aoki: ${actor}`,
              outlets: [],
            },
          ],
        }),
        context({
          holds: {
            ...context().holds,
            cast: ['Ruri Aoki: Omigawa, Chiaki', 'Ruri Aoki: Kajiwara, Gakuto'],
          },
        })
      )
    expect(cast('Gakuto Kajiwara')).toContain('cast')
    expect(cast('Somebody Else')).not.toContain('cast')
  })

  it('leaves out only who died', () => {
    const dead = (name: string) => story(['cast'], { deceased: [name] })
    expect(sections(dead('Someone Else'))).toContain('cast')
    expect(sections(dead('Chiaki Omigawa'))).not.toContain('cast')
  })

  it('does not repeat a block the draft has', () => {
    const body = [{ type: 'catalog' as const, section: 'songs' as const }]
    expect(illustrate(body, story(['music']), context())).not.toContainEqual(
      body[0]
    )
  })

  it('drops the source line of a synopsis', () => {
    expect(catalogSections(context()).synopsis).toBe(
      'A girl wakes up with horns.'
    )
  })
})
