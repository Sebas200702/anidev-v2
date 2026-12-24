/**
 * Contract between the player and whoever drives it as a shared room.
 *
 * @module domains/player/services/room-state/types
 * @remarks
 * The player knows nothing about parties: a room hands over its controls and
 * its queue transport, and the player routes every surface through them.
 */
import type { PlaybackControls } from '@player/services/coordinator'
import type { QueueTransport } from '@player/services/transport'
import type { ComponentType } from 'react'
import type { RoomVersion } from './version'

/** Shared actions a person may be locked out of. */
export type RoomAction = 'play' | 'skip' | 'seek' | 'rate'

/** The controls that act on everybody; volume and captions stay personal. */
export type RoomControls = Pick<
  PlaybackControls,
  'play' | 'pause' | 'toggle' | 'seek' | 'setRate'
>

/** Someone shown on the strip of the floating player. */
export interface RoomPerson {
  id: string
  name: string
  avatar?: string | null
}

/** A room driving the player. */
export interface PlayerRoom {
  /** Page of the room. */
  href: string
  controls: RoomControls
  transport: QueueTransport
  /** The current item reached its end on this device. */
  onItemEnded: (uid: string) => void
  /**
   * The page has a player of its own for something else: the room stops on
   * this device only, so two players never meet.
   */
  setAway?: (isAway: boolean) => void
  /** Leaves the room; closing the floating player does it. */
  leave?: () => void
  /** Takes the place of the queue wherever the player shows it. */
  Panel?: ComponentType
  /** Goes over the picture in fullscreen and outside the room's page. */
  Overlay?: ComponentType
}

/** What the player's surfaces read about the room. */
export interface RoomSessionState {
  room: PlayerRoom | null
  name: string
  people: readonly RoomPerson[]
  /** Actions this person may not do on their own; the room answers the press. */
  locked: readonly RoomAction[]
  /** The ones among them they cannot even ask for. */
  off: readonly RoomAction[]
  /** People whose ask this person can answer right now. */
  waiting: number
  /** What is on has not started: people's devices are still loading it. */
  isWaiting: boolean
  /** The cut of the episode everybody has to match, once it is known. */
  version: RoomVersion | null
}
