import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'https://anidev.example',
  },
}))
const m = vi.hoisted(() => ({
  isEmailEnabled: vi.fn(),
  sendEmail: vi.fn(),
  createVerificationOTP: vi.fn(),
  verifyEmailOTP: vi.fn(),
  store: new Map<string, number>(),
}))
vi.mock('@lib/email', () => ({
  isEmailEnabled: m.isEmailEnabled,
  sendEmail: m.sendEmail,
}))
vi.mock('@lib/auth/server', () => ({
  EMAIL_CODE_TTL_SECONDS: 600,
  auth: {
    api: {
      createVerificationOTP: m.createVerificationOTP,
      verifyEmailOTP: m.verifyEmailOTP,
    },
  },
}))
// `store` holds the TTL of a code key and the value of a counter.
vi.mock('@lib/cache/client', () => ({
  redis: {
    ttl: async (key: string) => m.store.get(key) ?? -2,
    incr: async (key: string) => {
      m.store.set(key, (m.store.get(key) ?? 0) + 1)
      return m.store.get(key)
    },
    expire: async () => 1,
    set: async (key: string, _: string, __: string, ttl: number) =>
      m.store.set(key, ttl),
    del: async (key: string) => m.store.delete(key),
  },
}))

const { emailVerificationService: service } = await import(
  '@auth/services/email-verification'
)

const user = { id: 'u1', email: 'hana@example.com', emailVerified: false }
const CODE_KEY = 'auth:email-code:u1'

beforeEach(() => {
  vi.resetAllMocks()
  m.store.clear()
  m.isEmailEnabled.mockReturnValue(true)
  m.createVerificationOTP.mockResolvedValue('482913')
})

describe('isNeeded', () => {
  it('asks only unverified users, and only when email works', () => {
    expect(service.isNeeded(user)).toBe(true)
    expect(service.isNeeded({ emailVerified: true })).toBe(false)
    m.isEmailEnabled.mockReturnValue(false)
    expect(service.isNeeded(user)).toBe(false)
  })
})

describe('send', () => {
  it('emails the code and makes the next one wait', async () => {
    expect(await service.send(user)).toBe(60)
    expect(m.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'hana@example.com',
        subject: expect.stringContaining('482913'),
      })
    )
    expect(await service.getStatus('u1')).toEqual({
      isSent: true,
      retryAfter: 60,
    })
    await expect(service.send(user)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    })
    expect(m.sendEmail).toHaveBeenCalledTimes(1)
  })

  it('stops after five in an hour', async () => {
    for (let sent = 0; sent < 5; sent += 1) {
      await service.send(user)
      m.store.set(CODE_KEY, 500)
    }
    await expect(service.send(user)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    })
  })

  it('can be tried again at once when the email fails', async () => {
    m.sendEmail.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(service.send(user)).rejects.toMatchObject({
      code: 'EXTERNAL_API_ERROR',
    })
    expect(await service.getStatus('u1')).toEqual({
      isSent: false,
      retryAfter: 0,
    })
  })
})

describe('verify', () => {
  it.each([
    ['INVALID_OTP', 'VERIFICATION_CODE_INVALID', true],
    ['OTP_EXPIRED', 'VERIFICATION_CODE_EXPIRED', false],
    ['TOO_MANY_ATTEMPTS', 'VERIFICATION_CODE_EXPIRED', false],
  ])('turns %s into %s', async (reason, code, isStillSent) => {
    m.store.set(CODE_KEY, 500)
    m.verifyEmailOTP.mockRejectedValue({ body: { code: reason } })
    await expect(service.verify(user, '000000')).rejects.toMatchObject({ code })
    expect((await service.getStatus('u1')).isSent).toBe(isStillSent)
  })

  it('checks the code against the own email', async () => {
    await service.verify(user, '482913')
    expect(m.verifyEmailOTP).toHaveBeenCalledWith({
      body: { email: 'hana@example.com', otp: '482913' },
    })
  })
})
