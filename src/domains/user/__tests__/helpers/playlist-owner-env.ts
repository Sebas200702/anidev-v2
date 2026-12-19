/**
 * Registers the module mocks of the playlist owner repository tests: the queued db (via
 * `@/test-utils/db-queue-env`) and a no-op `lockUserPlaylists`. Load it with `await vi.hoisted(() => import(...))`.
 *
 * @module domains/user/__tests__/helpers/playlist-owner-env
 */
import { vi } from 'vitest'
import '@/test-utils/db-queue-env'

vi.mock('@user/repositories/playlist/helpers', async (original) => ({
  ...(await original<object>()),
  lockUserPlaylists: vi.fn(),
}))
