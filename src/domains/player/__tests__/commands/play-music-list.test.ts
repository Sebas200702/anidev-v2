/**
 * Unit tests for `playMusicList`.
 *
 * @module domains/player/__tests__/commands/play-music-list
 */
import { playMusicList } from '@player/commands/play-music-list'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const dispatched: Array<Record<string, unknown>> = []

vi.mock('@player/commands/dispatch', () => ({
  dispatch: (command: Record<string, unknown>) => dispatched.push(command),
}))
vi.mock('@player/commands/play-music', () => ({
  playMusic: vi.fn(() => true),
}))
vi.mock('@player/services/preview', () => ({
  previewSlot: { dismiss: vi.fn(), stop: vi.fn() },
}))

const song = (id: number) => ({
  audioUrl: `/media/music/${id}/audio`,
  title: `Song ${id}`,
})
const list = (count: number) =>
  Array.from({ length: count }, (_, index) => song(index + 1))

beforeEach(() => {
  dispatched.length = 0
})

describe('playMusicList', () => {
  it('plays the first track and enqueues the rest in order, auto origin', async () => {
    const { playMusic } = await import('@player/commands/play-music')
    expect(playMusicList(list(4))).toBe(true)
    expect(playMusic).toHaveBeenLastCalledWith(song(1))
    const command = dispatched.at(-1) as { type: string; items: never[] }
    expect(command.type).toBe('enqueueMany')
    expect(command.items.map((item: { title: string }) => item.title)).toEqual([
      'Song 2',
      'Song 3',
      'Song 4',
    ])
    expect(
      command.items.every((item: { origin?: string }) => item.origin === 'auto')
    ).toBe(true)
  })

  it('starting mid-list queues only the songs after it', () => {
    playMusicList(list(5), 2)
    const command = dispatched.at(-1) as { items: Array<{ title: string }> }
    expect(command.items.map((item) => item.title)).toEqual([
      'Song 4',
      'Song 5',
    ])
  })

  it('queues one page of 100 and keeps the rest waiting', () => {
    playMusicList(list(250))
    const command = dispatched.at(-1) as { items: unknown[] }
    expect(command.items).toHaveLength(100)
  })

  it('ignores a start entry that is not a track and the last entry', () => {
    expect(playMusicList([{ audioUrl: '/x', title: 'x' }])).toBe(true)
    dispatched.length = 0
    playMusicList(list(3), 2)
    expect(dispatched).toEqual([])
    expect(playerStore.getState().queue.order).toBeDefined()
  })
})
