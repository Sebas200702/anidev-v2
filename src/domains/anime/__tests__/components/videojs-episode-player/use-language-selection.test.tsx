// @vitest-environment happy-dom
/**
 * Unit tests for hydration-safe language and source selection.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/use-language-selection
 */
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  type LanguageSelection,
  useLanguageSelection,
} from '@anime/components/videojs-episode-player/use-language-selection'
import type { PlaybackLanguageOption } from '@anime/components/videojs-episode-player/language-options'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const source = (id: string) => ({
  id,
  provider: 'p',
  serverName: null,
  format: 'hls',
  quality: null,
  priority: Number.parseInt(id, 10),
  url: `/s/${id}`,
})
const option = (
  kind: 'sub' | 'dub',
  language: string,
  sources: string[]
): PlaybackLanguageOption => ({ kind, language, label: language, sources })

interface Props {
  languages: PlaybackLanguageOption[]
  ids: string[]
}

let root: Root
let latest: LanguageSelection

const Probe = ({ languages, ids }: Props) => {
  latest = useLanguageSelection({
    languages,
    sources: ids.map(source),
    preferredLanguage: 'es',
  })
  return null
}
const render = (props: Props) =>
  act(async () => {
    root.render(createElement(Probe, props))
  })

beforeEach(() => {
  root = createRoot(document.createElement('div'))
})
afterEach(async () => {
  await act(async () => root.unmount())
})

describe('useLanguageSelection under hydration', () => {
  it('selects the initial language when candidates arrive late', async () => {
    await render({ languages: [], ids: [] })
    expect(latest.selected).toBeUndefined()
    await render({
      languages: [option('dub', 'es', ['1']), option('sub', 'es', ['1'])],
      ids: ['1'],
    })
    expect(latest.selected?.kind).toBe('sub')
    expect(latest.fallback.source?.id).toBe('1')
  })

  it('never changes an existing selection automatically', async () => {
    await render({ languages: [option('dub', 'es', ['1'])], ids: ['1'] })
    expect(latest.selected?.kind).toBe('dub')
    await render({
      languages: [option('dub', 'es', ['1']), option('sub', 'es', ['2', '1'])],
      ids: ['1', '2'],
    })
    expect(latest.selected?.kind).toBe('dub')
  })

  it('keeps the playing source when a better one arrives', async () => {
    await render({ languages: [option('sub', 'es', ['20'])], ids: ['20'] })
    expect(latest.fallback.source?.id).toBe('20')
    await render({
      languages: [option('sub', 'es', ['10', '20'])],
      ids: ['10', '20'],
    })
    expect(latest.fallback.source?.id).toBe('20')
  })

  it('moves on from the playing source when it fails after a replacement', async () => {
    await render({ languages: [option('sub', 'es', ['20'])], ids: ['20'] })
    await render({
      languages: [option('sub', 'es', ['10', '20'])],
      ids: ['10', '20'],
    })
    await act(async () => latest.fallback.reportFailure(5))
    expect(latest.fallback.source?.id).toBe('10')
  })
})
