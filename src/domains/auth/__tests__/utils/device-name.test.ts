/**
 * @module domains/auth/__tests__/utils/device-name
 */
import { describeDevice } from '@auth/utils/device-name'
import { expect, it } from 'vitest'

const CHROME =
  'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'

it.each([
  [`Mozilla/5.0 (Windows NT 10.0) ${CHROME}`, 'Chrome on Windows', false],
  [
    `Mozilla/5.0 (Windows NT 10.0) ${CHROME} Edg/140.0`,
    'Edge on Windows',
    false,
  ],
  [`Mozilla/5.0 (Linux; Android 15) ${CHROME}`, 'Chrome on Android', true],
  [null, 'Unknown device', false],
])('names %s', (userAgent, name, isPhone) => {
  expect(describeDevice(userAgent)).toEqual({ name, isPhone })
})
