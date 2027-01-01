/**
 * Public exports of the sign-in of a TV from a phone.
 *
 * @module domains/auth/services/device-link
 */
export { buildQr, formatUserCode, normalizeUserCode } from './code'
export { deviceLinkService } from './service'
export type * from './types'
