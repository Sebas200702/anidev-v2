/**
 * Profile a visitor saved on this device from the preferences page.
 *
 * @module shared/utils/client-session/local-profile
 * @remarks
 * Reads `site.profile` of the `anidev:settings` group directly: `src/shared`
 * cannot import the settings domain. Keep the key in sync with
 * `SETTINGS_KEYS.site`.
 */

const SITE_SETTINGS_KEY = 'anidev:settings'

export interface LocalProfile {
  readonly name: string | null
  readonly avatar: string | null
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

/** Name and avatar picked locally; both `null` when none was saved. */
export const readLocalProfile = (): LocalProfile => {
  try {
    const site = asRecord(
      JSON.parse(localStorage.getItem(SITE_SETTINGS_KEY) ?? 'null')
    )
    const profile = asRecord(site?.profile)
    const name =
      typeof profile?.name === 'string' && profile.name.trim()
        ? profile.name.trim()
        : null
    const src = asRecord(profile?.avatar)?.src
    return { name, avatar: typeof src === 'string' ? src : null }
  } catch {
    return { name: null, avatar: null }
  }
}
