import { describe, expect, it } from 'vitest'
import { groupFacts } from '@people/utils/entity-facts'
import { factLimit, normaliseFactValues } from '@people/utils/fact-values'

const jobs = (...values: string[]) => normaliseFactValues('occupation', values)

describe('occupations', () => {
  it('reads every voice role once as Voice actor', () => {
    expect(jobs('seiyū', 'voice actor', 'dub actor')).toEqual(['Voice actor'])
  })

  it('drops plain actor beside a specific or voice role', () => {
    expect(jobs('actor', 'film actor')).toEqual(['Film actor'])
    expect(jobs('actor', 'seiyū')).toEqual(['Voice actor'])
    expect(jobs('actor', 'singer')).toEqual(['Singer', 'Actor'])
  })

  it('drops musician beside a composer or a singer', () => {
    expect(jobs('musician', 'composer')).toEqual(['Composer'])
    expect(jobs('musician', 'singer-songwriter')).toEqual(['Singer-songwriter'])
    expect(jobs('musician', 'mangaka')).toEqual(['Manga artist', 'Musician'])
  })

  it('drops words too vague to stand beside a real occupation', () => {
    expect(jobs('mangaka', 'artist', 'visual artist')).toEqual(['Manga artist'])
    expect(jobs('artist')).toEqual(['Artist'])
    expect(jobs('singer', 'fashion')).toEqual(['Singer'])
  })

  it('drops plain director and counts animator as direction', () => {
    expect(jobs('animator', 'director', 'anime director', 'singer')).toEqual([
      'Singer',
      'Anime director',
      'Animator',
    ])
  })

  it('renames mangaka and tarento', () => {
    expect(jobs('comics artist', 'mangaka')).toEqual(['Manga artist'])
    expect(jobs('tarento', 'owarai tarento')).toEqual(['TV personality'])
    expect(jobs('comics artist')).toEqual(['Comics artist'])
  })

  it('orders voice, manga, music, direction, then the rest', () => {
    expect(
      jobs('writer', 'film director', 'singer', 'illustrator', 'seiyū', 'poet')
    ).toEqual([
      'Voice actor',
      'Illustrator',
      'Singer',
      'Film director',
      'Writer',
      'Poet',
    ])
  })

  it('keeps unknown values in sentence case, proper names inside', () => {
    expect(jobs('fictional ninja', 'Tracen Academy student')).toEqual([
      'Ninja',
      'Tracen Academy student',
    ])
    expect(jobs('High School Student', 'high school student')).toEqual([
      'High school student',
    ])
    expect(jobs('iPhone repairer', 'mech pilot')).toEqual([
      'iPhone repairer',
      'Mech pilot',
    ])
  })
})

describe('other kinds', () => {
  it('words genres without "music"', () => {
    expect(
      normaliseFactValues('genre', [
        'pop music',
        'popular music',
        'rock music',
        'video game music',
        'game',
        'J-pop',
      ])
    ).toEqual(['Pop', 'Rock', 'Video game music', 'J-pop'])
  })

  it('words instruments and drops what is not one', () => {
    expect(
      normaliseFactValues('instrument', [
        'voice',
        'soprano',
        'recording artist',
        'drum kit',
        'electronic keyboard',
        'musical keyboard',
        'bass instrument',
        'bass guitar',
      ])
    ).toEqual(['Vocals', 'Drums', 'Keyboard', 'Bass guitar'])
  })

  it('joins spellings of one agency or label, the spaced one kept', () => {
    expect(
      normaliseFactValues('agency', ['kenproduction', 'Ken Production'])
    ).toEqual(['Ken Production'])
    expect(
      normaliseFactValues('agency', ['EARLY WING', 'Early Wing', 'pro-tanc'])
    ).toEqual(['Early Wing', 'pro-tanc'])
    expect(
      normaliseFactValues('label', ['Teichiku Entertainment, Inc'])
    ).toEqual(['Teichiku Entertainment'])
  })

  it('cleans hobbies, awards, works and loose punctuation', () => {
    expect(normaliseFactValues('hobby', ['reading', 'Reading'])).toEqual([
      'Reading',
    ])
    expect(
      normaliseFactValues('award', ['star on Hollywood Walk of Fame'])
    ).toEqual(['Star on Hollywood Walk of Fame'])
    expect(
      normaliseFactValues('notable_work', ['voice acting', 'dubbing', '86'])
    ).toEqual(['86'])
    expect(normaliseFactValues('species', ['Undisclosed', 'human'])).toEqual([
      'Human',
    ])
    expect(normaliseFactValues('dislike', ['" Cadin'])).toEqual(['Cadin'])
    expect(
      normaliseFactValues('first_appearance', ['Episode 82B (Silverman), '])
    ).toEqual(['Episode 82B (Silverman)'])
  })

  it('leaves names of people and aliases as they are', () => {
    expect(normaliseFactValues('alias', ['nana', 'NANA'])).toEqual(['nana'])
  })
})

describe('groupFacts', () => {
  it('normalises each kind and leaves out an emptied one', () => {
    expect(
      groupFacts([
        { kind: 'occupation', value: 'seiyū' },
        { kind: 'notable_work', value: 'dubbing' },
      ])
    ).toEqual({ occupation: ['Voice actor'] })
  })

  it('shows four occupations and eight of the rest', () => {
    expect(factLimit('occupation')).toBe(4)
    expect(factLimit('award')).toBe(8)
  })
})
