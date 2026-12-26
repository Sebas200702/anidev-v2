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

const act = vi.hoisted(() => vi.fn())
vi.mock('@party/session', async (load) => ({ ...(await load()), act }))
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

const answers: Record<string, unknown> = {
  '/api/anime/5/episodes/3': {
    number: 3,
    title: 'Sympathy for the Devil',
    synopsis: 'Spike chases a bounty.',
    aired: '1998-11-06',
    duration: null,
    imageUrl: '',
  },
  '/api/anime/5': {
    malId: 5,
    slug: 'cowboy-bebop',
    title: 'Cowboy Bebop',
    imageUrl: '/poster.jpg',
    genres: ['Action'],
    synopsis: 'Bounty hunters.',
  },
}

beforeEach(() => {
  act.mockReset()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => ({
      ok: path in answers,
      json: async () => ({ data: answers[path] }),
    }))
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
    expect(textOf(host)).toContain('This episode')
    expect(textOf(host)).toContain('E03')
    expect(textOf(host)).toContain('6 Nov 1998')
    expect(textOf(host)).toContain('Sympathy for the Devil')
    expect(textOf(host)).toContain('25 min')
    expect(textOf(host)).toContain('Added by Noa')
    expect(textOf(host)).toContain('From the anime')
    expect(host.querySelector('[data-picture]')?.getAttribute('src')).toBe(
      '/art.jpg'
    )
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      '/anime/5/cowboy-bebop'
    )
  })

  it('shows a glyph instead of a picture and no link for a trailer', () => {
    roomWith('t1', { title: 'PV 1', subtitle: 'Teaser' })
    const host = render(<RoomNow />)
    expect(textOf(host)).toContain('This trailer')
    expect(host.querySelector('[data-picture]')).toBeNull()
    expect(host.querySelector('span[aria-hidden]')).not.toBeNull()
    expect(textOf(host)).not.toContain('From the anime')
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

  it('picks the neighbour of the queue that is pressed', () => {
    setLiveRoom({
      items: {
        e1: createItem('e1', { title: 'One' } as never),
        e2: createItem('e2', { title: 'Two' } as never),
        e3: createItem('e3', { title: 'Three' } as never),
      },
      order: ['e1', 'e2', 'e3'],
      playback: playing('e2'),
    })
    const host = render(<RoomNow />)
    const next = host.querySelector<HTMLButtonElement>(
      '[aria-label="Next in queue: Three"]'
    )
    next?.click()
    expect(act).toHaveBeenCalledWith('pick', {
      type: 'setCurrent',
      payload: { uid: 'e3' },
    })
    expect(
      host.querySelector('[aria-label="Previous in queue: One"]')
    ).not.toBeNull()
  })
})
