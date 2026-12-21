/**
 * Name of a device from its user agent.
 *
 * @module domains/auth/utils/device-name/util
 */

/** Tried in order: most browsers also claim to be Chrome and Safari. */
const BROWSERS = [
  [/Edg\w*\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
] as const

const SYSTEMS = [
  [/Xbox/, 'Xbox'],
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
] as const

const PHONES = new Set(['Android', 'iOS'])

type Names = readonly (readonly [pattern: RegExp, name: string])[]

const match = (names: Names, text: string) =>
  names.find(([pattern]) => pattern.test(text))?.[1]

/** `Chrome on Windows`, and whether it is a phone or tablet. */
export const describeDevice = (
  userAgent: string | null | undefined
): { name: string; isPhone: boolean } => {
  const browser = match(BROWSERS, userAgent ?? '')
  const system = match(SYSTEMS, userAgent ?? '')
  return {
    name:
      browser && system
        ? `${browser} on ${system}`
        : (browser ?? system ?? 'Unknown device'),
    isPhone: PHONES.has(system ?? ''),
  }
}
