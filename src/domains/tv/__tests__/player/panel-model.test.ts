/** Specs of the TV settings panel. */
import { buildPanel } from '@tv/player/panel-model'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const onSelectLanguage = vi.fn()
const onSelectSubtitle = vi.fn()
const onQuality = vi.fn()
const onRate = vi.fn()

const source = (kind: 'sub' | 'dub', language: string, label: string) => ({
  kind,
  language,
  label,
  sourceIds: ['a'],
})

const build = () =>
  buildPanel({
    language: {
      languages: [
        source('sub', 'es', 'Spanish'),
        source('sub', 'en', 'English'),
        source('dub', 'es', 'Spanish dub'),
      ] as never,
      selectedKey: 'sub:es',
      servers: [],
      activeServerId: null,
      onSelectLanguage,
      onSelectSubtitle,
      onSelectServer: vi.fn(),
    },
    quality: { heights: [480, 1080, 720], quality: 720, onSelect: onQuality },
    rate: { rate: 1, onSelect: onRate },
  })

const find = (column: string, id: string) =>
  build()
    .find((entry) => entry.id === column)
    ?.options.find((entry) => entry.id === id)

beforeEach(() => vi.clearAllMocks())

describe('buildPanel', () => {
  it('has a column per setting with the current choice checked', () => {
    const checked = build().map(({ id, options }) => [
      id,
      options.find(({ isChecked }) => isChecked)?.id,
    ])
    expect(checked).toEqual([
      ['audio', 'original'],
      ['subtitles', 'sub:es'],
      ['quality', '720'],
      ['speed', '1'],
    ])
  })

  it('lists the best quality first, after Auto', () => {
    const quality = build().find(({ id }) => id === 'quality')
    expect(quality?.options.map(({ label }) => label)).toEqual([
      'Auto',
      '1080p',
      '720p',
      '480p',
    ])
  })

  it('applies what is picked', () => {
    find('audio', 'dub:es')?.onPick()
    find('subtitles', 'sub:en')?.onPick()
    find('subtitles', 'off')?.onPick()
    find('quality', 'auto')?.onPick()
    find('speed', '1.5')?.onPick()
    expect(onSelectLanguage.mock.calls).toEqual([['dub:es'], ['sub:en']])
    expect(onSelectSubtitle).toHaveBeenCalledWith(null)
    expect(onQuality).toHaveBeenCalledWith('auto')
    expect(onRate).toHaveBeenCalledWith(1.5)
  })
})
