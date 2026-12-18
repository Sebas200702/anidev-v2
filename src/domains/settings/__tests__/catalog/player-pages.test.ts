/**
 * The pages of "Player" as the mockup shows them.
 *
 * @module domains/settings/__tests__/catalog/player-pages
 */
import { findSettingsPage } from '@settings/catalog'
import type { Setting } from '@settings/catalog'
import { describe, expect, it } from 'vitest'

const rowsOf = (slug: string): Setting[] =>
  findSettingsPage(slug)?.page.blocks.flatMap(({ settings }) => settings) ?? []
const row = (slug: string, label: string) => {
  const found = rowsOf(slug).find((item) => item.label === label)
  if (!found) throw new Error(`${slug} has no row ${label}`)
  return found
}
const labels = (setting: Setting) =>
  'options' in setting.control
    ? setting.control.options.map(({ label }) => label)
    : []
const blocks = (slug: string) =>
  findSettingsPage(slug)?.page.blocks.map((block) => [
    block.title,
    block.settings.map(({ label }) => label),
  ])

describe('Queue', () => {
  const page = findSettingsPage('queue')?.page
  it('says what it is and shows a preview', () => {
    expect(page?.description).toBe('What plays next, whatever it is.')
    expect(page?.preview).toBe('queue')
  })
  it('locks only "On all my devices" for a visitor', () => {
    const { control } = row('queue', 'Keep it')
    const options = 'options' in control ? control.options : []
    expect(
      options.filter(({ account }) => account).map(({ label }) => label)
    ).toEqual(['On all my devices'])
  })
  it('has the rows in the blocks of the mockup', () =>
    expect(blocks('queue')).toEqual([
      [undefined, ['One queue for everything', 'Keep it']],
      [
        'Adding',
        ['What I add goes', 'Playing something else', 'Allow repeats'],
      ],
      [
        'Continuing by itself',
        [
          'Go on to the next',
          'Wait before an episode',
          'Ask if I am still there',
          'When nothing is left',
        ],
      ],
    ]))
  it('keeps the queue on this device, or until AniDev closes, or in the account', () => {
    const setting = row('queue', 'Keep it')
    expect(labels(setting)).toEqual([
      'Until I close AniDev',
      'On this device',
      'On all my devices',
    ])
    expect(setting.fallback).toBe('device')
    expect(setting.hint).toBeUndefined()
  })
  it('keeps the queue when something else plays, by default', () => {
    const setting = row('queue', 'Playing something else')
    expect(labels(setting)).toEqual([
      'Keeps the queue',
      'Replaces the queue',
      'Asks me',
    ])
    expect(setting.fallback).toBe('keep')
  })
  it('allows no repeats by default', () =>
    expect(row('queue', 'Allow repeats').fallback).toBe(false))
  it('goes on to the next episode, chapter and song by default', () => {
    const setting = row('queue', 'Go on to the next')
    expect(labels(setting)).toEqual(['Episode', 'Chapter', 'Song'])
    expect(setting.fallback).toEqual(['episode', 'manga', 'music'])
  })
  it('waits 5 seconds, from 0 to 15', () => {
    const setting = row('queue', 'Wait before an episode')
    expect(setting.control).toMatchObject({
      min: 0,
      max: 15,
      step: 1,
      unit: 's',
    })
    expect(setting.fallback).toBe(5)
  })
  it('asks after 3 episodes by default', () => {
    const setting = row('queue', 'Ask if I am still there')
    expect(labels(setting)).toEqual([
      'Never',
      'After 3 episodes',
      'After 5 episodes',
    ])
    expect(setting.fallback).toBe(3)
  })
  it('plays something similar when nothing is left, by default', () => {
    const setting = row('queue', 'When nothing is left')
    expect(labels(setting)).toEqual([
      'Stop',
      'Start again',
      'Next season',
      'Play something similar',
      'Exit',
    ])
    expect(setting.fallback).toBe('similar')
  })
})

describe('Mini player', () => {
  it('has the rows in the blocks of the mockup', () =>
    expect(blocks('mini-player')).toEqual([
      [undefined, ['Use the mini player', 'When I leave the player']],
      [
        'How it works',
        ['For', 'Also when I scroll past the video', 'Place', 'Size'],
      ],
    ]))
  it('chooses what happens without it only while it is off', () =>
    expect(row('mini-player', 'When I leave the player').needs).toEqual({
      path: 'player.mini.isEnabled',
      off: true,
    }))
  it('places it at the bottom right by default', () => {
    const setting = row('mini-player', 'Place')
    expect(labels(setting)).toEqual([
      'Bottom right',
      'Bottom left',
      'Top right',
      'Top left',
      'Where I drop it',
    ])
    expect(setting.fallback).toBe('bottom-right')
  })
  it('is 400 px wide by default, from 240 to 560 in steps of 20', () => {
    const setting = row('mini-player', 'Size')
    expect(setting.control).toMatchObject({ min: 240, max: 560, step: 20 })
    expect(setting.fallback).toBe(400)
  })
})

describe('Controls', () => {
  it('has the rows of the mockup in order', () =>
    expect(rowsOf('controls').map(({ label }) => label)).toEqual([
      'Volume when I arrive',
      'Speed',
      'Jump',
      'Hold to play at 2×',
      'Hide controls after',
      'Start in full screen',
      'When I change tabs',
      'Remember my changes in each title',
    ]))
  it('keeps playing when the tab changes, and can pause or float', () => {
    const setting = row('controls', 'When I change tabs')
    expect(labels(setting)).toEqual(['Keep playing', 'Pause', 'Float'])
    expect(setting.fallback).toBe('play')
  })
  it('hides the controls after 2, 3 or 5 seconds, or never', () =>
    expect(labels(row('controls', 'Hide controls after'))).toEqual([
      '2 seconds',
      '3 seconds',
      '5 seconds',
      'Never',
    ]))
  it('holds for double speed and remembers each title by default', () => {
    expect(row('controls', 'Hold to play at 2×').fallback).toBe(true)
    expect(row('controls', 'Start in full screen').fallback).toBe(false)
    const remember = row('controls', 'Remember my changes in each title')
    expect(remember.fallback).toBe(true)
    expect(remember.hint).toBe('Language, server, speed and manga layout.')
  })
})

describe('Picture', () => {
  it('has no mobile data row: that lives in Data and battery', () => {
    const labelsOf = findSettingsPage('picture')?.page.blocks.flatMap(
      ({ settings }) => settings.map(({ label }) => label)
    )
    expect(labelsOf).toBeDefined()
    expect(labelsOf).not.toContain('On mobile data')
  })
})

describe('Data and battery', () => {
  const page = findSettingsPage('saving')?.page
  it('says what it is, with no preview', () => {
    expect(page?.title).toBe('Data and battery')
    expect(page?.description).toBe('What changes when you are not at home.')
    expect(page?.preview).toBeUndefined()
  })
  it('lives in the Player category', () =>
    expect(findSettingsPage('saving')?.category.title).toBe('Player'))
  it('has the rows in the blocks of the mockup', () =>
    expect(blocks('saving')).toEqual([
      ['On mobile data', ['Video', 'Songs', 'Manga pages']],
      [
        'On battery',
        ['Pause the image enhancement', 'Let the screen sleep while I read'],
      ],
    ]))
  it('plays video at 720p on mobile data by default', () => {
    const setting = row('saving', 'Video')
    expect(labels(setting)).toEqual(['Auto', '720p', '480p', '360p'])
    expect(setting.fallback).toEqual({ mode: 'fixed', height: 720 })
  })
  it('plays high songs and light manga pages by default', () => {
    expect(labels(row('saving', 'Songs'))).toEqual(['High', 'Light'])
    expect(row('saving', 'Songs').fallback).toBe('high')
    expect(labels(row('saving', 'Manga pages'))).toEqual(['Original', 'Light'])
    expect(row('saving', 'Manga pages').fallback).toBe('light')
  })
  it('pauses the enhancement on battery and keeps the screen awake by default', () => {
    expect(row('saving', 'Pause the image enhancement').fallback).toBe(true)
    expect(row('saving', 'Let the screen sleep while I read').fallback).toBe(
      false
    )
  })
})
