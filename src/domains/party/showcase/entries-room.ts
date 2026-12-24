/**
 * Showcase entries of the parts of a room.
 *
 * @module domains/party/showcase/entries-room
 */
import type { ShowcaseEntry } from '@components/showcase'
import {
  numberControl,
  selectControl,
  textControl,
} from '@components/showcase/controls'
import PermissionTableShowcase from '@party/components/PermissionTable/permission-table-showcase.astro'
import RoomHeaderShowcase from '@party/components/RoomHeader/room-header-showcase.astro'
import RoomQueueShowcase from '@party/components/RoomQueue/room-queue-showcase.astro'
import RoomTicket from '@party/components/room-ticket/room-ticket.astro'
import {
  DEFAULT_ROLE_PERMISSIONS,
  PARTY_PERMISSIONS,
  PERMISSION_LEVELS,
} from '@party/constants'
import { partyPeopleFixture, partyRoomFixture } from '@party/fixtures'
import { PERMISSION_COPY } from '@party/utils/permission-copy'

const { code, name, accessType, memberCount } = partyRoomFixture

const levelControls = (path: string) =>
  PARTY_PERMISSIONS.map((permission) =>
    selectControl(
      `${path}.${permission}`,
      PERMISSION_COPY[permission].title,
      PERMISSION_LEVELS
    )
  )

/** Header, permissions, what you can do and the ticket. */
export const roomPartEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'room-header',
    title: 'RoomHeader',
    owner: 'party',
    summary:
      'Name of the room, how close this device is to its second, who is inside and the way out.',
    component: RoomHeaderShowcase,
    fixture: {
      code,
      name,
      people: partyPeopleFixture,
      total: memberCount,
      status: 'synced',
    },
    controls: [
      textControl('name', 'Name'),
      numberControl('total', 'People'),
      selectControl('status', 'Sync', [
        'connecting',
        'synced',
        'catching',
        'held',
        'reconnecting',
      ]),
    ],
    presets: [
      { label: 'Catching up', values: { status: 'catching' } },
      { label: 'Paused here', values: { status: 'held' } },
      { label: 'Reconnecting', values: { status: 'reconnecting' } },
    ],
  },
  {
    slug: 'permission-table',
    title: 'PermissionTable',
    owner: 'party',
    summary:
      'Allow, ask first or block each action, for DJs and for listeners.',
    component: PermissionTableShowcase,
    fixture: { levels: DEFAULT_ROLE_PERMISSIONS },
    controls: levelControls('levels.listener'),
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'room-queue',
    title: 'WhatYouCanDo',
    owner: 'party',
    summary: 'What a person may do in the room and what they have to ask for.',
    component: RoomQueueShowcase,
    fixture: { levels: DEFAULT_ROLE_PERMISSIONS.listener },
    controls: levelControls('levels'),
    stageClass: 'max-w-sm',
  },
  {
    slug: 'room-ticket',
    title: 'RoomTicket',
    owner: 'party',
    summary: 'The code of the room, ready to copy or share.',
    component: RoomTicket,
    fixture: { code, name, accessType },
    controls: [
      textControl('code', 'Code'),
      textControl('name', 'Name'),
      selectControl('accessType', 'Access', ['public', 'private', 'password']),
    ],
    stageClass: 'max-w-2xl',
  },
]
