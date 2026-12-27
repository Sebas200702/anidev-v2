import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () =>
  import('@shared/__tests__/helpers/media-url-mock').then((m) =>
    m.mediaUrlModule()
  )
)

const {
  mapCharacterAppearance,
  mapCharacterProfile,
  mapPersonCredit,
  mapPersonProfile,
  mapPersonVoice,
  normalizeCastRole,
} = await import('@people/mappers')

describe('normalizeCastRole', () => {
  it.each([
    ['MAIN', 'Main'],
    ['Main', 'Main'],
    [' Supporting ', 'Supporting'],
    ['BACKGROUND', 'Background'],
    ['Cameo', 'Supporting'],
    [null, 'Supporting'],
  ])('%s → %s', (raw, expected) => {
    expect(normalizeCastRole(raw)).toBe(expected)
  })
})

describe('character mappers', () => {
  const row = {
    malId: 417,
    name: 'Lelouch Lamperouge',
    nameKanji: 'ルルーシュ',
    favorites: 100,
    about: null,
    gender: 'Male',
    dateOfBirth: new Date('2000-12-05T00:00:00Z'),
    bloodType: 'A',
    height: 178,
    weight: null,
    age: '17',
    birthday: null,
    hairColor: null,
    eyeColor: null,
  }

  it('groups voice actors by language in input order', () => {
    const profile = mapCharacterProfile(row, [
      { language: 'Japanese', staffId: 1, name: 'Fukuyama' },
      { language: 'English', staffId: 2, name: 'Green' },
      { language: 'English', staffId: 3, name: 'Other' },
    ])
    expect(profile.dateOfBirth).toBe('2000-12-05')
    expect(profile.imageUrl).toBe('https://cdn.test/character/417')
    expect(
      profile.voiceActors.map((g) => [g.language, g.actors.length])
    ).toEqual([
      ['Japanese', 1],
      ['English', 2],
    ])
  })

  it('normalizes the appearance role and picks the medium image', () => {
    expect(
      mapCharacterAppearance({
        medium: 'manga',
        malId: 9,
        title: 'X',
        titleEnglish: 'X English',
        titleJapanese: 'エックス',
        role: 'MAIN',
      })
    ).toEqual({
      medium: 'manga',
      malId: 9,
      title: 'X',
      titleEnglish: 'X English',
      titleJapanese: 'エックス',
      role: 'Main',
      imageUrl: 'https://cdn.test/manga/9',
    })
  })
})

describe('person mappers', () => {
  it('maps the profile with its counts', () => {
    const counts = { voices: 3, animeCredits: 1, mangaCredits: 0, music: 2 }
    const profile = mapPersonProfile(
      {
        malId: 5,
        name: 'Kanno',
        favorites: null,
        givenName: 'Yoko',
        familyName: 'Kanno',
        birthday: null,
        gender: null,
        about: null,
        birthplace: 'Sendai',
        bloodType: null,
        nameNative: null,
        deathDate: null,
        activeFrom: null,
        activeTo: null,
        height: 160,
      },
      counts,
      [{ site: 'Official website', url: 'https://example.com/' }]
    )
    expect(profile).toMatchObject({
      birthplace: 'Sendai',
      height: 160,
      links: [{ label: 'Official website', href: 'https://example.com/' }],
    })
    expect(profile.counts).toEqual(counts)
    expect(profile.imageUrl).toBe('https://cdn.test/staff/5')
  })

  it('maps a voice with no anime to an empty list', () => {
    const voice = mapPersonVoice({
      characterId: 7,
      characterName: 'Guts',
      language: 'Japanese',
      anime: null,
    })
    expect(voice.anime).toEqual([])
    expect(voice.character.imageUrl).toBe('https://cdn.test/character/7')
  })

  it('forwards anime title variants on voice roles', () => {
    const voice = mapPersonVoice({
      characterId: 7,
      characterName: 'Guts',
      language: 'Japanese',
      anime: [
        {
          malId: 33,
          title: 'Kenpuu Denki Berserk',
          titleEnglish: 'Berserk',
          titleJapanese: '剣風伝奇ベルセルク',
          role: 'MAIN',
        },
      ],
    })
    expect(voice.anime).toEqual([
      {
        malId: 33,
        title: 'Kenpuu Denki Berserk',
        titleEnglish: 'Berserk',
        titleJapanese: '剣風伝奇ベルセルク',
        role: 'Main',
        imageUrl: 'https://cdn.test/anime/33',
      },
    ])
  })

  it('maps a credit with every position and title variants', () => {
    expect(
      mapPersonCredit({
        medium: 'anime',
        malId: 1,
        title: 'Cowboy Bebop',
        titleEnglish: 'Cowboy Bebop',
        titleJapanese: 'カウボーイビバップ',
        year: 1998,
        score: 8.75,
        positions: ['Director', 'Storyboard'],
      })
    ).toEqual({
      medium: 'anime',
      malId: 1,
      title: 'Cowboy Bebop',
      titleEnglish: 'Cowboy Bebop',
      titleJapanese: 'カウボーイビバップ',
      year: 1998,
      score: 8.75,
      positions: ['Director', 'Storyboard'],
      imageUrl: 'https://cdn.test/anime/1',
    })
  })
})
