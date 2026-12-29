/**
 * The AniParty tickets, room cards and notes on the board `Cards-final-4`.
 *
 * @module domains/party/__tests__/components/room-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describeRoom } from '@party/components/room-card/describe'
import { describeAccess } from '@party/components/room-door/access'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(
    join(process.cwd(), 'src/domains/party/components', path),
    'utf8'
  )

describe('describeAccess', () => {
  it.each([
    ['public', 'Public · anyone can walk in'],
    ['password', 'Password · you need this code and the password'],
    ['invite', 'Invite · only people with the code get in'],
  ] as const)('says how one gets into a %s room', (type, line) => {
    expect(describeAccess(type)).toBe(line)
  })
})

describe('tickets', () => {
  it('draws the door and the invitation with the shared stub', () => {
    for (const file of [
      'room-door/door-ticket.astro',
      'invite-friends/invite-card.astro',
    ]) {
      expect(read(file)).toContain('party-ticket')
      expect(read(file)).toContain('<TicketStub')
    }
  })

  it('shows the code on the door and voids a room with no way in', () => {
    const door = read('room-door/door-ticket.astro')
    expect(door).toContain('<CodeCells')
    expect(door).toContain('VOID')
    expect(door).toContain('data-room-door')
    expect(door).toContain('id="door-password"')
  })
})

describe('open rooms', () => {
  it('draws a room on the shared tile and row', () => {
    expect(read('room-card/room-card.astro')).toContain('<CardTile')
    expect(read('room-card/room-row.astro')).toContain('<CardRow')
    const list = read('open-rooms/open-rooms.astro')
    expect(list).toContain('data-view="grid"')
    expect(list).toContain('data-view="list"')
  })

  it('lets the view preference pick the layout, on every screen', () => {
    const list = read('open-rooms/open-rooms.astro')
    expect(list).toContain('data-view-root="grid"')
    expect(list).toContain('<ViewSwitch')
    expect(list).not.toMatch(/(max-md|md):hidden/)
  })
})

describe('describeRoom', () => {
  it('says the kind, the crowd and what plays', () => {
    const playing = { kind: 'music', title: 'Opening', subtitle: 'Band' }
    expect(describeRoom(12, playing as never)).toEqual({
      crowd: 'Song · 12 listening',
      playing: 'Opening, Band',
    })
    expect(describeRoom(2, null)).toEqual({
      crowd: '2 inside',
      playing: 'Picking what to play',
    })
  })
})

describe('cached lobby', () => {
  const page = readFileSync(
    join(process.cwd(), 'src/pages/party/index.astro'),
    'utf8'
  )

  it('renders the same rooms and dialog for everybody', () => {
    expect(page).not.toMatch(/isGuest/)
    expect(page).toContain('<CreateRoom />')
    expect(read('open-rooms/open-rooms.astro')).not.toMatch(/isGuest/)
    expect(read('create-room/create-room.astro')).not.toMatch(/isGuest/)
  })

  it('ships both ways of the dialog, the sign-in one hidden', () => {
    const dialog = read('create-room/create-room.astro')
    expect(dialog).toContain('<SignInFirst />')
    expect(dialog).toContain('<form data-create-room')
    expect(read('create-room/sign-in-first.astro')).toContain(
      'data-room-sign-in hidden'
    )
  })

  it('keeps a code from the address resolved on the server', () => {
    expect(page).toContain('wayIn(code, !isRealUser(Astro.locals.user))')
  })
})
