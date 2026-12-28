/**
 * A list of names as one would say it: "Ari", "Ari and Mika", "Ari, Mika and 2
 * more".
 *
 * @module domains/party/utils/join-names
 */
import { clientText } from '@shared/i18n/translate/client'
export const joinNames = (names: readonly string[]): string => {
  if (names.length === 0) return clientText('Only the host')
  if (names.length > 3)
    return clientText('{names} and {count} more', {
      names: names.slice(0, 2).join(', '),
      count: names.length - 2,
    })
  const last = names.at(-1) ?? ''
  return names.length === 1
    ? last
    : clientText('{names} and {last}', {
        names: names.slice(0, -1).join(', '),
        last,
      })
}
