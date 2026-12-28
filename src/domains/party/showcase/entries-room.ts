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
import InviteCard from '@party/components/invite-friends/invite-card.astro'
import CodeCells from '@party/components/code-cells/code-cells.astro'
import CodeInput from '@party/components/code-input/code-input.astro'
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

/** Header, permissions, what you can do and the invitation. */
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
    slug: 'invite-card',
    title: 'InviteCard',
    owner: 'party',
    summary: 'The code of the room, ready to copy.',
    component: InviteCard,
    fixture: {
      code,
      name,
      accessType,
      memberCount,
      artworkUrl: partyRoomFixture.nowPlaying?.artworkUrl,
    },
    controls: [
      textControl('code', 'Code'),
      textControl('name', 'Name'),
      numberControl('memberCount', 'People'),
      selectControl('accessType', 'Access', ['public', 'invite', 'password']),
      selectControl('layout', 'Layout', ['row', 'sheet']),
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'code-cells',
    title: 'CodeCells',
    owner: 'party',
    summary: 'A room code, one cell per character.',
    component: CodeCells,
    fixture: { code },
    controls: [
      textControl('code', 'Code'),
      selectControl('size', 'Size', ['md', 'lg']),
    ],
    stageClass: 'max-w-md',
  },
  {
    slug: 'code-input',
    title: 'CodeInput',
    owner: 'party',
    summary: 'The code field of the lobby, drawn as cells.',
    component: CodeInput,
    fixture: { id: 'showcase-code' },
    controls: [textControl('value', 'Typed')],
    stageClass: 'max-w-md',
  },
]
