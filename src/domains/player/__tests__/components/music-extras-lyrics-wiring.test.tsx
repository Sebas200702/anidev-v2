// @vitest-environment happy-dom
/**
 * Wiring of the music extras (sleep, A-B loop), the lyric view (line seek,
 * offset) and the karaoke sheet, rendered with the real components.
 *
 * @module domains/player/__tests__/components/music-extras-lyrics-wiring
 */
import { KaraokeSheetView } from '@player/components/KaraokeSheet'
import { LyricsStage } from '@player/components/LyricsStage'
import { buildMusicSettingsTree } from '@player/components/SettingsAside/trees/music'
import { useMusicSettings } from '@player/components/SettingsAside/use-music-settings'
import { lyricsPrefsStore } from '@player/services/lyrics'
import { patchMusicExtras } from '@player/services/music-extras'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const spies = vi.hoisted(() => ({
  seek: vi.fn(),
  setSleep: vi.fn(),
  cancelSleep: vi.fn(),
  markLoop: vi.fn(),
  clearLoop: vi.fn(),
}))

vi.mock('@player/services/coordinator', () => ({
  playbackControls: { seek: spies.seek },
}))
vi.mock('@player/services/music-extras', async (original) => ({
  ...(await original<object>()),
  musicExtrasControls: {
    setSleep: spies.setSleep,
    cancelSleep: spies.cancelSleep,
    markLoop: spies.markLoop,
    clearLoop: spies.clearLoop,
    setLoopPoint: vi.fn(),
  },
}))
vi.mock('@player/components/LyricsStage/use-current-lyrics', () => ({
  useCurrentLyrics: () => ({
    status: 'ready',
    retry: vi.fn(),
    musicId: 1,
    mode: 'audio',
    item: { uid: 'a', kind: 'music' },
    data: {
      isSynced: true,
      isPending: false,
      lines: [
        { timeMs: 1000, text: 'one' },
        { timeMs: 5000, text: 'two' },
        { timeMs: 9000, text: 'three' },
      ],
    },
  }),
}))
vi.mock('@player/stores/use-player-store', () => ({
  usePlaybackStatus: () => 'paused',
  usePlaybackPosition: () => 0,
  usePlaybackDuration: () => 200,
  usePlayerStore: (select: (state: unknown) => unknown) =>
    select({ prefs: { crossfadeSeconds: 0 } }),
}))
vi.mock('@player/components/PrefsPanel/OtherSections', () => ({
  ShortcutsSection: () => null,
}))

let root: Root
let host: HTMLElement

const render = async (node: React.ReactNode) =>
  act(async () => root.render(node))

const byText = (text: string) =>
  [...host.querySelectorAll<HTMLElement>('button,[role^="menuitem"]')].find(
    (entry) =>
      entry.textContent?.includes(text) ||
      entry.getAttribute('aria-label')?.includes(text)
  )

const click = async (element?: HTMLElement | null) => {
  if (!element) throw new Error('control not found')
  await act(async () => element.click())
}

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.clearAllMocks()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  patchMusicExtras({ sleep: undefined, sleepStatus: undefined, loop: {} })
  lyricsPrefsStore.setState({ isVisible: true, offsetMs: 0 })
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

function MusicView({ id }: Readonly<{ id: string }>) {
  return <>{buildMusicSettingsTree(useMusicSettings()).views[id]?.render()}</>
}

function SleepValue() {
  const rows = buildMusicSettingsTree(useMusicSettings()).groups.flatMap(
    ({ rows }) => rows
  )
  return <>{rows.find(({ id }) => id === 'sleep')?.value}</>
}

describe('music extras wiring', () => {
  it('reads the sleep timer as Off while no timer runs', async () => {
    await render(<SleepValue />)
    expect(host.textContent).toBe('Off')
  })

  it('the sleep view starts a timed, end-of-track and end-of-queue sleep', async () => {
    await render(<MusicView id="sleep" />)
    for (const [label, choice] of [
      ['15 minutes', { kind: 'time', minutes: 15 }],
      ['End of track', { kind: 'track' }],
      ['End of queue', { kind: 'queue' }],
    ] as const) {
      await click(byText(label))
      expect(spies.setSleep).toHaveBeenLastCalledWith(choice)
    }
  })

  it('offers to turn the timer off once a sleep runs', async () => {
    patchMusicExtras({ sleep: { kind: 'track' } })
    await render(<MusicView id="sleep" />)
    await click(byText('Turn the timer off'))
    expect(spies.cancelSleep).toHaveBeenCalledOnce()
  })

  it('the loop view marks A, then B, then clears', async () => {
    await render(<MusicView id="loop" />)
    await click(byText('Mark A here'))
    expect(spies.markLoop).toHaveBeenCalledOnce()
    await act(async () => patchMusicExtras({ loop: { a: 10 } }))
    expect(byText('Mark B here')).toBeTruthy()
    await act(async () => patchMusicExtras({ loop: { a: 10, b: 20 } }))
    await click(byText('Clear the loop'))
    expect(spies.clearLoop).toHaveBeenCalledOnce()
  })
})

describe('lyrics stage wiring', () => {
  it('clicking a line seeks to its time, corrected by the offset', async () => {
    await render(<LyricsStage />)
    await click(byText('two'))
    expect(spies.seek).toHaveBeenLastCalledWith(5)
    lyricsPrefsStore.setState({ offsetMs: 500 })
    await act(async () => {})
    await click(byText('three'))
    expect(spies.seek).toHaveBeenLastCalledWith(8.5)
  })

  it('the offset buttons nudge and reset the shared offset in English', async () => {
    await render(<LyricsStage />)
    await click(
      host.querySelector('[aria-label="Advance lyrics by 0.1 seconds"]')
    )
    expect(lyricsPrefsStore.getState().offsetMs).toBe(100)
    expect(host.textContent).toContain('Offset')
    expect(host.textContent).not.toContain('Desfase')
    await click(
      host.querySelector('[aria-label="Delay lyrics by 0.1 seconds"]')
    )
    expect(lyricsPrefsStore.getState().offsetMs).toBe(0)
    await click(
      host.querySelector('[aria-label="Advance lyrics by 0.1 seconds"]')
    )
    await click(host.querySelector('[aria-label="Reset offset"]'))
    expect(lyricsPrefsStore.getState().offsetMs).toBe(0)
  })
})

describe('karaoke sheet', () => {
  const props = {
    title: 'Yuusha',
    status: 'playing' as const,
    position: 1,
    duration: 100,
    positionLabel: '0:01',
    durationLabel: '1:40',
    onToggle: vi.fn(),
    onSeek: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
  }

  it('closes on Escape right after opening, with no click inside first', async () => {
    const onClose = vi.fn()
    await render(
      <KaraokeSheetView {...props} onClose={onClose}>
        <div />
      </KaraokeSheetView>
    )
    const sheet = host.querySelector('[data-karaoke-sheet]')
    expect(document.activeElement).toBe(sheet)
    await act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('close, previous, play and next buttons call their handlers', async () => {
    const onClose = vi.fn()
    await render(
      <KaraokeSheetView {...props} onClose={onClose}>
        <div />
      </KaraokeSheetView>
    )
    for (const label of ['Close lyrics', 'Previous', 'Pause', 'Next'])
      await click(host.querySelector(`[aria-label="${label}"]`))
    expect(onClose).toHaveBeenCalledOnce()
    expect(props.onPrevious).toHaveBeenCalledOnce()
    expect(props.onToggle).toHaveBeenCalledOnce()
    expect(props.onNext).toHaveBeenCalledOnce()
  })
})
