/** A language tag AniDev renders the interface in. */
export type Locale =
  'en' | 'es-419' | 'pt-BR' | 'fr' | 'id' | 'de' | 'it' | 'ja'

export interface LocaleInfo {
  tag: Locale
  /** First URL segment; empty for the default language. */
  prefix: string
  /** Own name of the language, for the switcher. */
  label: string
  dir: 'ltr' | 'rtl'
  /** `beta` is usable but not indexed: nobody has reviewed it yet. */
  status: 'ready' | 'beta'
}
