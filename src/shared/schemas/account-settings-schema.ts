/**
 * Settings an account keeps.
 *
 * @module shared/schemas/account-settings-schema
 */
import { z } from 'zod'
import { MAX_SETTINGS_BYTES } from './constants'

const group = z.record(z.string(), z.json()).optional()

/**
 * One object per group. The server only stores them, so it checks their shape
 * and size; each part of the app validates its own when it reads it.
 */
export const accountSettingsSchema = z
  .strictObject({
    site: group,
    player: group,
    music: group,
    lyrics: group,
    reader: group,
  })
  .refine(
    (settings) =>
      new TextEncoder().encode(JSON.stringify(settings)).length <=
      MAX_SETTINGS_BYTES,
    { message: 'Too many settings' }
  )

export type AccountSettings = z.infer<typeof accountSettingsSchema>
