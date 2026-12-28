/**
 * Translation for browser scripts; reads the dictionary the page embeds.
 *
 * @module shared/i18n/translate/client
 */
import { readMessages } from '@shared/i18n/client'
import { format } from '@shared/i18n/messages'

export const clientText = (
  english: string,
  values: Record<string, string | number> = {}
): string => {
  const texts: Record<string, string> = readMessages('ui', {})
  return format(texts[english] ?? english, values)
}
