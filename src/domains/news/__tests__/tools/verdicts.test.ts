import { describe, expect, it, vi } from 'vitest'
import { judgeFact } from '@news/tools/check-facts/verdicts'
import type { EntryFacts } from '@news/tools/check-facts/types'

vi.mock('@config/env', () => ({ env: {} }))

const anime = (more: Partial<EntryFacts> = {}): EntryFacts => ({
  type: 'anime',
  names: {
    director: ['Mori, Ken'],
    studio: ['Studio Kite'],
    author: ['Sato, Aki'],
    source: ['Manga'],
  },
  premiere: '2025-04-05',
  episodes: 12,
  season: null,
  born: null,
  died: null,
  voices: [{ character: 'Aoi, Rin', actors: ['Tano, Yui'] }],
  works: [],
  isAired: true,
  ...more,
})
const judge = (relation: string, value: string, facts = anime()) =>
  judgeFact(facts, { relation: relation as 'director', value }).verdict

describe('confirmed', () => {
  it('takes a whole name in either order, marks and long vowels apart', () => {
    expect(judge('director', 'Ken Mōri')).toBe('confirmed')
    expect(judge('studio', 'studio kite')).toBe('confirmed')
    expect(judge('author', 'Aki Satou')).toBe('confirmed')
    expect(judge('voice', 'Rin Aoi: Yui Tano')).toBe('confirmed')
    expect(judge('premiere', '2025-04')).toBe('confirmed')
    expect(judge('episodes', '12')).toBe('confirmed')
    expect(judge('source', 'manga')).toBe('confirmed')
  })

  it('never takes a part of a name', () => {
    expect(judge('director', 'Mori')).toBe('unknown')
    expect(judge('voice', 'Rin: Yui Tano')).toBe('unknown')
    expect(judge('studio', 'Kite')).toBe('unknown')
  })

  it('takes no premiere finer than the catalog has', () => {
    const year = anime({ premiere: '2025' })
    expect(judge('premiere', '2025-04-05', year)).toBe('unknown')
  })

  it('takes no episode count of an entry that has not aired', () => {
    const soon = anime({ isAired: false, episodes: 1 })
    expect(judge('episodes', '1', soon)).toBe('unknown')
  })
})

describe('what news may have changed is never contradicted', () => {
  it.each([
    ['director', 'Jun Abe'],
    ['studio', 'Studio Lark'],
    ['voice', 'Rin Aoi: Mio Kase'],
    ['voice', 'Nobody: Mio Kase'],
    ['premiere', '2027-04'],
    ['premiere', '2019'],
    ['episodes', '24'],
    ['season', '2'],
    ['magazine', 'Weekly Comet'],
    ['worked_on', 'Unheard Of'],
    ['source', 'Novel'],
    ['author', 'Jun Abe'],
  ])('%s %s', (relation, value) => {
    expect(judge(relation, value)).toBe('unknown')
  })

  it('leaves a character with several voices open', () => {
    const two = anime({
      voices: [{ character: 'Aoi, Rin', actors: ['Tano, Yui', 'Kase, Mio'] }],
    })
    expect(judge('voice', 'Rin Aoi: Yui Tano', two)).toBe('unknown')
  })

  it('answers unknown when the catalog lacks the data', () => {
    const bare = anime({ names: {}, premiere: null, episodes: null })
    expect(judge('director', 'Jun Abe', bare)).toBe('unknown')
    expect(judge('born', '1990', bare)).toBe('unknown')
    expect(judge('died', '2026-12-21', bare)).toBe('unknown')
    expect(judge('premiere', 'soon')).toBe('unknown')
  })
})

describe('contradicted, only what no news changes', () => {
  const person = anime({ type: 'staff', born: '1946-04-19' })

  it('a birth date, with the value of the catalog', () => {
    const answer = judgeFact(person, { relation: 'born', value: '1950' })
    expect(answer).toEqual({ verdict: 'contradicted', catalog: '1946-04-19' })
    expect(judge('born', '--04-20', person)).toBe('contradicted')
    expect(judge('born', '1946', person)).toBe('confirmed')
    expect(judge('born', 'April 1950', person)).toBe('unknown')
    expect(judge('born', '--04-19', anime({ born: '1946' }))).toBe('unknown')
  })

  it('the author of a printed work, when no word of the name is its', () => {
    const manga = anime({ type: 'manga' })
    expect(judge('author', 'Jun Abe', manga)).toBe('contradicted')
    expect(judge('author', 'Jun Sato', manga)).toBe('unknown')
    expect(judge('author', 'Abe', manga)).toBe('unknown')
  })

  it('original against adapted', () => {
    expect(judge('source', 'Original')).toBe('contradicted')
    const own = anime({ names: { source: ['Original'] } })
    expect(judge('source', 'Manga', own)).toBe('contradicted')
  })
})
