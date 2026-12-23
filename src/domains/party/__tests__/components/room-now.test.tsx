// @vitest-environment happy-dom
import { RoomNow } from '@party/components/RoomNow/RoomNow'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createItem,
  createMember,
  render,
  setLiveRoom,
  setRoom,
  textOf,
} from './room-test-support'

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@components/picture/Picture', () => ({
  Picture: ({ imageUrl }: { imageUrl: string }) => (
    <img data-picture src={imageUrl} alt="" />
  ),
}))

const playing = (uid: string) => ({
  uid,
  status: 'playing' as const,
  positionAt: { position: 1, wallClock: 1 },
  rate: 1,
})

const roomWith = (uid: string, change: Record<string, unknown>) =>
  setLiveRoom({
    items: { [uid]: createItem(uid, change as never) },
    order: [uid],
    playback: playing(uid),
  })

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { synopsis: 'Spike chases a bounty.' } }),
    })
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('RoomNow', () => {
  it('renders nothing when nothing plays', () => {
    setRoom()
    expect(render(<RoomNow />).innerHTML).toBe('')
  })

  it('describes the episode that plays, with its page and who added it', async () => {
    setLiveRoom({
      members: [createMember('noa', { name: 'Noa' }), createMember('me')],
      items: {
        e1: createItem('e1', {
          kind: 'episode',
          resourceId: 'episode:5:3',
          title: 'Sympathy for the Devil',
          subtitle: 'Cowboy Bebop',
          artworkUrl: '/art.jpg',
          durationSeconds: 1470,
          payload: { malId: 5, number: 3 },
          addedBy: 'noa',
        } as never),
      },
      order: ['e1'],
      playback: playing('e1'),
    })
    const host = render(<RoomNow />)
    await vi.waitFor(() => expect(textOf(host)).toContain('Spike chases'))
    expect(textOf(host)).toContain('This episode · E03')
    expect(textOf(host)).toContain('Sympathy for the Devil')
    expect(textOf(host)).toContain('25 min')
    expect(textOf(host)).toContain('Cowboy Bebop · Added by Noa')
    expect(host.querySelector('[data-picture]')?.getAttribute('src')).toBe(
      '/art.jpg'
    )
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      '/anime/5/episode/3'
    )
  })

  it('shows a glyph instead of a picture and no link for a trailer', () => {
    roomWith('t1', { title: 'PV 1', subtitle: 'Teaser' })
    const host = render(<RoomNow />)
    expect(textOf(host)).toContain('This trailer')
    expect(host.querySelector('[data-picture]')).toBeNull()
    expect(host.querySelector('span[aria-hidden]')).not.toBeNull()
    expect(host.querySelector('a')).toBeNull()
    expect(textOf(host)).not.toContain('min')
  })

  it('leaves the subtitle out for a song and links to its page', () => {
    roomWith('m1', {
      kind: 'music',
      resourceId: 'music:7',
      title: 'Tank',
      subtitle: 'Seatbelts',
      payload: { musicId: 7 },
      durationSeconds: 20,
    })
    const host = render(<RoomNow />)
    expect(textOf(host)).toContain('This song')
    expect(textOf(host)).not.toContain('Seatbelts')
    expect(textOf(host)).toContain('1 min')
    expect(host.querySelector('a')?.getAttribute('href')).toContain('/music/7')
  })

  it('says chapter for manga and links to the chapter', () => {
    roomWith('c1', {
      kind: 'manga',
      resourceId: 'manga:9:12',
      title: 'Chapter 12',
      payload: { mangaId: 9, chapterId: 12 },
    })
    const host = render(<RoomNow />)
    expect(textOf(host)).toContain('This chapter')
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      '/manga/9/chapter/12'
    )
  })
})
