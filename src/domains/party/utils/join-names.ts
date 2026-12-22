/**
 * A list of names as one would say it: "Ari", "Ari and Mika", "Ari, Mika and 2
 * more".
 *
 * @module domains/party/utils/join-names
 */
export const joinNames = (names: readonly string[]): string => {
  if (names.length === 0) return 'Only the host'
  if (names.length > 3)
    return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
  const last = names.at(-1)
  return names.length === 1
    ? `${last}`
    : `${names.slice(0, -1).join(', ')} and ${last}`
}
