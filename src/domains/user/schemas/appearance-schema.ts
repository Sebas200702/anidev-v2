/**
 * How a user wants AniDev to look.
 *
 * @module domains/user/schemas/appearance-schema
 */
import { z } from 'zod'
import {
  MAX_CUSTOM_THEMES,
  MAX_THEME_NAME,
  THEME_MODES,
  THEME_PRESETS,
} from '@utils/theme'

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i)
  .toLowerCase()

/** A theme made by the user. */
export const customThemeSchema = z.strictObject({
  id: z.string().regex(/^c[a-z0-9]{1,24}$/),
  name: z.string().trim().min(1).max(MAX_THEME_NAME),
  hue: z.number().min(0).max(360),
  intensity: z.number().min(0).max(100),
  accent: hexColorSchema,
})

/**
 * Mode, chosen theme and the themes of the user.
 *
 * @remarks
 * The values end up in a style sheet, so only numbers and hex colours pass.
 */
export const appearanceSchema = z
  .strictObject({
    mode: z.enum(THEME_MODES),
    themeId: z.string(),
    accent: hexColorSchema.optional(),
    customThemes: z.array(customThemeSchema).max(MAX_CUSTOM_THEMES),
  })
  .refine(
    ({ themeId, customThemes }) =>
      [...THEME_PRESETS, ...customThemes].some(({ id }) => id === themeId),
    { path: ['themeId'], message: 'Unknown theme' }
  )
