import { describe, expect, it } from 'vitest'
import {
  buildEntityTitle,
  buildSongTitle,
  buildTabTitle,
  HOME_TITLE,
} from '@seo/utils/page-title'

describe('page titles', () => {
  it('home title is keyword based', () => {
    expect(HOME_TITLE).toBe('AniDev - Discover Anime, Manga & Anime Music')
  })

  it.each([
    ['anime', 'Cowboy Bebop', 'Cowboy Bebop (Anime) - AniDev'],
    ['manga', 'Berserk', 'Berserk (Manga) - AniDev'],
    ['character', 'Satoru Gojou', 'Satoru Gojou - Character - AniDev'],
    ['staff', 'Hayao Miyazaki', 'Hayao Miyazaki - Anime Staff - AniDev'],
    ['studio', 'Studio Pierrot', 'Studio Pierrot - Anime Studio - AniDev'],
    ['magazine', 'Shonen Jump', 'Shonen Jump - Manga Magazine - AniDev'],
    ['artist', 'LiSA', 'LiSA - Anime Music Artist - AniDev'],
  ] as const)('overview of %s', (section, name, expected) => {
    expect(buildEntityTitle(section, name)).toBe(expected)
  })

  it('tab titles are "{name} {label} - AniDev"', () => {
    expect(buildTabTitle('anime', 'Cowboy Bebop', 'characters')).toBe(
      'Cowboy Bebop Characters & Voice Actors - AniDev'
    )
    expect(buildTabTitle('manga', 'Berserk', 'chapters')).toBe(
      'Berserk Chapters - AniDev'
    )
  })

  it('an unknown or overview tab falls back to the overview title', () => {
    expect(buildTabTitle('anime', 'Cowboy Bebop', 'overview')).toBe(
      'Cowboy Bebop (Anime) - AniDev'
    )
    expect(buildTabTitle('anime', 'Cowboy Bebop', 'nope')).toBe(
      'Cowboy Bebop (Anime) - AniDev'
    )
  })

  it('song titles carry artist and theme context', () => {
    expect(
      buildSongTitle({
        title: 'Believe',
        artist: 'Folder5',
        animeTitle: 'One Piece',
        typeCode: 'OP',
      })
    ).toBe('Believe by Folder5 - One Piece Opening - AniDev')
    expect(buildSongTitle({ title: 'Believe', typeCode: 'UNK' })).toBe(
      'Believe - Anime Song - AniDev'
    )
    expect(buildSongTitle({ title: 'X', artist: 'Y', typeCode: 'ED' })).toBe(
      'X by Y - Anime Ending - AniDev'
    )
  })
})
