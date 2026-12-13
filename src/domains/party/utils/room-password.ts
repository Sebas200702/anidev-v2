/**
 * Room password hashing.
 *
 * @module domains/party/utils/room-password
 * @remarks
 * Reuses Better Auth's `scrypt` helpers (`better-auth/crypto`), the same
 * algorithm that protects account passwords, instead of inventing one. The
 * hash is server-only and never leaves the repository layer.
 */
import { hashPassword, verifyPassword } from 'better-auth/crypto'

/** Hashes a room password with a fresh salt. */
export const hashRoomPassword = (password: string) => hashPassword(password)

/** Constant-time check of a candidate password against a stored hash. */
export const verifyRoomPassword = (password: string, hash: string) =>
  verifyPassword({ password, hash })
