/** Specs of the sign-in of a TV from a phone. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { api, deleteExpired } = vi.hoisted(() => ({
  api: {
    deviceCode: vi.fn(),
    signInDevice: vi.fn(),
    deviceVerify: vi.fn(),
    deviceApprove: vi.fn(),
    deviceDeny: vi.fn(),
  },
  deleteExpired: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@config/index', () => ({
  config: { baseUrl: 'https://example.test' },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn() },
}))
vi.mock('@lib/auth/server', () => ({ auth: { api } }))
vi.mock('@auth/repositories/device-code', () => ({
  deviceCodeRepository: { deleteExpired },
}))

const { deviceLinkService } = await import('@auth/services/device-link')
const headers = new Headers()
const fails = (error: string) =>
  Object.assign(new Error(error), { body: { error } })

beforeEach(() => {
  vi.clearAllMocks()
  deleteExpired.mockResolvedValue(undefined)
  api.deviceCode.mockResolvedValue({
    device_code: 'secret',
    user_code: 'ABCD2345',
    expires_in: 600,
    interval: 5,
  })
})

describe('deviceLinkService.start', () => {
  it('names the device and never hands its secret to the QR', async () => {
    const link = await deviceLinkService.start(null)
    expect(link).toMatchObject({
      deviceCode: 'secret',
      userCode: 'ABCD-2345',
      expiresInSeconds: 600,
      intervalSeconds: 5,
    })
    expect(api.deviceCode).toHaveBeenCalledWith({
      body: { client_id: 'anidev-tv', scope: expect.any(String) },
    })
  })

  it('gives a code even when the old ones could not be deleted', async () => {
    deleteExpired.mockRejectedValueOnce(new Error('db'))
    expect((await deviceLinkService.start(null)).userCode).toBe('ABCD-2345')
  })
})

describe('deviceLinkService.redeem', () => {
  it.each([
    ['authorization_pending', 'pending'],
    ['slow_down', 'pending'],
    ['access_denied', 'denied'],
    ['expired_token', 'expired'],
    ['invalid_grant', 'expired'],
  ])('reads %s as %s', async (error, status) => {
    api.signInDevice.mockRejectedValueOnce(fails(error))
    expect(await deviceLinkService.redeem('secret', headers)).toEqual({
      status,
    })
  })

  it('hands over the cookies of the session once approved', async () => {
    const session = new Headers({ 'set-cookie': 'session=1' })
    api.signInDevice.mockResolvedValueOnce({ headers: session })
    expect(await deviceLinkService.redeem('secret', headers)).toEqual({
      status: 'approved',
      headers: session,
    })
  })

  it('does not take a server failure for an answer', async () => {
    api.signInDevice.mockRejectedValueOnce(new Error('db'))
    await expect(deviceLinkService.redeem('secret', headers)).rejects.toThrow()
  })
})

describe('deviceLinkService.review', () => {
  it('shows which device asked', async () => {
    api.deviceVerify.mockResolvedValueOnce({
      status: 'pending',
      client_id: 'anidev-tv',
      scope: 'Chrome on Android',
    })
    expect(await deviceLinkService.review('abcd-2345', headers)).toEqual({
      userCode: 'ABCD-2345',
      device: 'Chrome on Android',
    })
  })

  it.each([
    ['already answered', { status: 'approved', client_id: 'anidev-tv' }],
    ['under review by another account', { status: 'pending' }],
  ])('offers nothing for a code %s', async (_, found) => {
    api.deviceVerify.mockResolvedValueOnce(found)
    expect(await deviceLinkService.review('ABCD2345', headers)).toBeUndefined()
  })

  it('offers nothing for an unknown or an empty code', async () => {
    api.deviceVerify.mockRejectedValueOnce(fails('invalid_request'))
    expect(await deviceLinkService.review('ABCD2345', headers)).toBeUndefined()
    expect(await deviceLinkService.review('--', headers)).toBeUndefined()
    expect(api.deviceVerify).toHaveBeenCalledTimes(1)
  })
})

describe('deviceLinkService.decide', () => {
  it('sends the answer with the session of the phone', async () => {
    api.deviceApprove.mockResolvedValueOnce({})
    api.deviceDeny.mockResolvedValueOnce({})
    const body = { userCode: 'ABCD2345' }
    expect(await deviceLinkService.decide('ABCD-2345', true, headers)).toBe(
      true
    )
    expect(api.deviceApprove).toHaveBeenCalledWith({ body, headers })
    expect(await deviceLinkService.decide('ABCD-2345', false, headers)).toBe(
      true
    )
    expect(api.deviceDeny).toHaveBeenCalledWith({ body, headers })
  })

  it('says when the code can no longer be answered', async () => {
    api.deviceApprove.mockRejectedValueOnce(fails('expired_token'))
    expect(await deviceLinkService.decide('ABCD2345', true, headers)).toBe(
      false
    )
  })
})
