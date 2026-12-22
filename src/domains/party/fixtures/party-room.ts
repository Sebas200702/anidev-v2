/**
 * Sample rooms for the showcase and the tests.
 *
 * @module domains/party/fixtures/party-room
 */
import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import type { PartyRoomPreview } from '@party/services/preview'

export const partyPeopleFixture = [
  { name: 'Ari', avatar: null },
  { name: 'Mika', avatar: null },
  { name: 'Noa', avatar: null },
]

/** Four people halfway through an episode. */
export const partyRoomFixture: PartyRoomPreview = {
  code: 'A78JGK5B',
  name: 'Friday Frieren club',
  accessType: 'public',
  ownerId: 'fixture-ari',
  isActive: true,
  revision: 1,
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
  chatMode: 'everyone',
  createdAt: new Date('2026-01-02T20:00:00Z'),
  memberCount: 4,
  people: partyPeopleFixture,
  nowPlaying: {
    kind: 'episode',
    title: "It Didn't Have to Be Magic...",
    subtitle: "Frieren: Beyond Journey's End",
    artworkUrl: undefined,
    durationSeconds: 1440,
    position: 768,
    isPlaying: true,
  },
  upNext: { title: 'Killing Magic', count: 5 },
}
