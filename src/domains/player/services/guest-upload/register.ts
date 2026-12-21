/**
 * Wires the guest progress upload to the anonymous session lifecycle.
 *
 * @module domains/player/services/guest-upload/register
 * @remarks
 * `ensureSession` (shared) must not import the player, so the player
 * registers itself here. Imported once by the layout boot script; the upload
 * code itself loads lazily, only when a guest session appears.
 */
import { onAnonymousSessionCreated } from '@utils/ensure-session'

onAnonymousSessionCreated(async (userId) => {
  const { uploadGuestProgress } = await import('./service')
  await uploadGuestProgress(userId)
})
