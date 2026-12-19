/**
 * Runtime validation of the cached client shell payloads.
 *
 * @module shared/utils/client-session/shell-validation
 */
import type {
  ClientShellAppearance,
  ClientShellData,
  ClientShellUser,
  ClientThemeMode,
} from './types'

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const isThemeMode = (value: unknown): value is ClientThemeMode =>
  value === 'dark' ||
  value === 'light' ||
  value === 'system' ||
  value === 'hour'

export const isValidUser = (value: unknown): value is ClientShellUser =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.email === 'string' &&
  (value.avatar === null || typeof value.avatar === 'string') &&
  typeof value.canVerifyEmail === 'boolean' &&
  (value.isAnonymous === undefined || typeof value.isAnonymous === 'boolean')

export const isValidAppearance = (
  value: unknown
): value is ClientShellAppearance =>
  isRecord(value) &&
  typeof value.themeCss === 'string' &&
  isThemeMode(value.themeMode)

export const isValidShellData = (value: unknown): value is ClientShellData =>
  isRecord(value) &&
  isValidUser(value.user) &&
  isValidAppearance(value.appearance)
