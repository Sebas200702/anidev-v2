/**
 * Shareable room codes.
 *
 * @module domains/party/utils/room-code
 */
import { randomInt } from 'node:crypto'
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@party/constants'

/**
 * Generates a random room code.
 *
 * @remarks
 * Uses `crypto.randomInt`, which is unbiased, so every character of the
 * alphabet is equally likely. Uniqueness is enforced by the database, not here.
 */
export const generateRoomCode = () =>
  Array.from(
    { length: ROOM_CODE_LENGTH },
    () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]
  ).join('')
