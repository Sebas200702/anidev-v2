/**
 * Shared vocabulary of the party-rooms domain.
 *
 * @module domains/party/types/party-types
 */

/** Who may enter a room: anyone listed, anyone with the code, or code plus password. */
export type PartyAccessType = 'public' | 'invite' | 'password'

/** A member's role inside a room. */
export type PartyMemberRole = 'host' | 'dj' | 'listener'

/** Things a member may be allowed to do in a room. */
export type PartyRoomAction =
  | 'controlPlayback'
  | 'editQueue'
  | 'changeRoles'
  | 'closeRoom'
