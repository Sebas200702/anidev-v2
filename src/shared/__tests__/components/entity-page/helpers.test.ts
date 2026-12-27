import {
  getBarWidths,
  getChartSummary,
  getInfoRowIcon,
} from '@components/entity-page/helpers'
import { IconCake, IconInfoCircle, IconMicrophone2 } from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'

describe('getBarWidths', () => {
  it('scales against the largest value and keeps tiny values visible', () => {
    expect(
      getBarWidths([
        { label: 'a', value: 100 },
        { label: 'b', value: 50 },
        { label: 'c', value: 1 },
        { label: 'd', value: 0 },
      ])
    ).toEqual([100, 50, 2, 0])
  })

  it('returns zeros for empty data', () => {
    expect(getBarWidths([{ label: 'a', value: 0 }])).toEqual([0])
  })
})

describe('getChartSummary', () => {
  it('names the peak and its label', () => {
    expect(
      getChartSummary(
        [
          { label: '2016', value: 9 },
          { label: '2017', value: 14 },
        ],
        'anime'
      )
    ).toBe('Peak 14 anime in 2017')
  })

  it('is empty without data', () => {
    expect(getChartSummary([], 'anime')).toBe('')
  })
})

describe('getInfoRowIcon', () => {
  it('matches the label by word, most specific first', () => {
    expect(getInfoRowIcon('Born')).toBe(IconCake)
    expect(getInfoRowIcon('Voice roles')).toBe(IconMicrophone2)
  })

  it.each([
    ['Active', 'CalendarEvent'],
    ['Also known as', 'Id'],
    ['Anime', 'DeviceTv'],
    ['Avg. score', 'ChartBar'],
    ['Birth name', 'Id'],
    ['Birthday', 'Cake'],
    ['Birthplace', 'MapPin'],
    ['Blood type', 'Droplet'],
    ['Born', 'Cake'],
    ['Credits', 'Books'],
    ['Demographic', 'Users'],
    ['Established', 'CalendarEvent'],
    ['Favorites', 'Heart'],
    ['Gender', 'GenderBigender'],
    ['Height', 'Ruler2'],
    ['Hobbies', 'Palette'],
    ['Hometown', 'MapPin'],
    ['Manga', 'Book'],
    ['Manga credits', 'Books'],
    ['Members', 'Users'],
    ['Music', 'Music'],
    ['Published', 'CalendarEvent'],
    ['Role', 'User'],
    ['Roles', 'User'],
    ['Score', 'ChartBar'],
    ['Serialization', 'Building'],
    ['Series', 'Stack2'],
    ['Source', 'Book'],
    ['Status', 'Progress'],
    ['Themes', 'Music'],
    ['Type', 'DeviceTv'],
    ['Voice roles', 'Microphone2'],
    ['Weight', 'Weight'],
    ['Years active', 'CalendarEvent'],
    ['Eyes', 'Eye'],
    ['Hair', 'User'],
    ['Skills', 'Tools'],
    ['Position', 'Tag'],
    ['Songs', 'Music'],
    ['Studio', 'Building'],
    ['Publishing', 'Progress'],
    ['Finished', 'Progress'],
    ['Hiatus', 'Progress'],
    ['Discontinued', 'Progress'],
    ['Also', 'InfoCircle'],
    ['Chapters', 'InfoCircle'],
    ['Volumes', 'InfoCircle'],
  ])('keeps the glyph of %s', (label, name) => {
    expect(getInfoRowIcon(label).displayName).toBe(name)
  })

  it.each([
    'Age',
    'Agency',
    'Affiliation',
    'Country',
    'Creator',
    'Died',
    'Dislikes',
    'Education',
    'Eye color',
    'First appearance',
    'Formed',
    'Founders',
    'Genres',
    'Hair color',
    'Headquarters',
    'Instruments',
    'Label',
    'Language',
    'Likes',
    'Nickname',
    'Occupation',
    'Owner',
    'Parent',
    'Publisher',
    'Species',
    'Staff page',
  ])('gives %s its own glyph', (label) => {
    expect(getInfoRowIcon(label)).not.toBe(IconInfoCircle)
  })

  it('tells apart the labels that contain one another', () => {
    const icons = ['Likes', 'Dislikes', 'Age', 'Agency', 'Language'].map(
      getInfoRowIcon
    )
    expect(new Set(icons).size).toBe(icons.length)
  })

  it('never leaves a row without a glyph', () => {
    expect(getInfoRowIcon('Nothing known')).toBe(IconInfoCircle)
  })
})
