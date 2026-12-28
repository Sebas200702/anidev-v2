/**
 * Showcase entries of the AniParty components.
 *
 * @module domains/party/showcase/entries
 */
import type { ShowcaseEntry } from '@components/showcase'
import {
  booleanControl,
  numberControl,
  selectControl,
  textControl,
} from '@components/showcase/controls'
import HowItWorks from '@party/components/how-it-works/how-it-works.astro'
import PartyFaq from '@party/components/party-faq/party-faq.astro'
import StartKinds from '@party/components/start-kinds/start-kinds.astro'
import OpenRooms from '@party/components/open-rooms/open-rooms.astro'
import PartyHero from '@party/components/party-hero/party-hero.astro'
import RoleGuide from '@party/components/role-guide/role-guide.astro'
import RoomCard from '@party/components/room-card/room-card.astro'
import RoomRow from '@party/components/room-card/room-row.astro'
import RoomDoor from '@party/components/room-door/room-door.astro'
import { partyRoomFixture as room } from '@party/fixtures'
import { roomPartEntries } from './entries-room'
import { partyTicketEntries } from './entries-ticket'

const roomControls = [
  textControl('room.name', 'Name'),
  numberControl('room.memberCount', 'People'),
  textControl('room.nowPlaying.title', 'Playing'),
  numberControl('room.nowPlaying.position', 'Position (s)'),
]

/** Lobby, door and the parts of a room. */
export const partyShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'party-hero',
    title: 'PartyHero',
    owner: 'party',
    summary: 'What an AniParty is, and the two ways into one.',
    component: PartyHero,
    fixture: { createModalId: 'create-party-room' },
    controls: [
      textControl('code', 'Code typed before'),
      textControl('codeError', 'Code error'),
    ],
    presets: [
      {
        label: 'Unknown code',
        values: { code: 'AAAA2222', codeError: 'No room with that code.' },
      },
    ],
  },
  {
    slug: 'open-rooms',
    title: 'OpenRooms',
    owner: 'party',
    summary: 'Public rooms, newest first; streamed into the lobby.',
    component: OpenRooms,
    fixture: {
      rooms: Promise.resolve([
        room,
        { ...room, code: 'FFPXQP8A', name: 'Bebop jazz hour' },
        { ...room, code: 'ZXEYDWAZ', name: 'Quiet room', nowPlaying: null },
      ]),
      createModalId: 'create-party-room',
    },
    controls: [],
  },
  {
    slug: 'room-card',
    title: 'RoomCard',
    owner: 'party',
    summary: 'An open room: what plays, how far in, and who is inside.',
    component: RoomCard,
    fixture: { room },
    controls: roomControls,
    stageClass: 'max-w-sm',
  },
  {
    slug: 'room-row',
    title: 'RoomRow',
    owner: 'party',
    summary: 'An open room as a row, the phone view of the card.',
    component: RoomRow,
    fixture: { room },
    controls: roomControls,
  },
  {
    slug: 'room-door',
    title: 'RoomDoor',
    owner: 'party',
    summary: 'What an invited person sees before going in.',
    component: RoomDoor,
    fixture: { room, state: 'open' },
    controls: [
      ...roomControls,
      selectControl('state', 'State', ['open', 'closed', 'removed']),
      booleanControl('isGuest', 'No account'),
      selectControl('room.accessType', 'Access', [
        'public',
        'invite',
        'password',
      ]),
    ],
    presets: [
      { label: 'Password', values: { 'room.accessType': 'password' } },
      { label: 'Guest', values: { isGuest: 'true' } },
      { label: 'Closed', values: { state: 'closed' } },
      { label: 'Removed', values: { state: 'removed' } },
    ],
  },
  {
    slug: 'role-guide',
    title: 'RoleGuide',
    owner: 'party',
    summary: 'What hosts, DJs and listeners do.',
    component: RoleGuide,
    fixture: {},
    controls: [],
  },
  {
    slug: 'start-kinds',
    title: 'StartKinds',
    owner: 'party',
    summary: 'Anime, music or manga: what a room can start with.',
    component: StartKinds,
    fixture: { createModalId: 'create-party-room' },
    controls: [],
  },
  {
    slug: 'how-it-works',
    title: 'HowItWorks',
    owner: 'party',
    summary: 'Create, share, play.',
    component: HowItWorks,
    fixture: {},
    controls: [],
  },
  {
    slug: 'party-faq',
    title: 'PartyFaq',
    owner: 'party',
    summary: 'Questions before the first room.',
    component: PartyFaq,
    fixture: {},
    controls: [],
  },
  ...roomPartEntries,
  ...partyTicketEntries,
]
