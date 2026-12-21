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
  ttls: new Map<string, number>(),
  evalSpy: vi.fn(),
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
// `store` holds the TTL of a code key and the value of a counter; `ttls` holds counter TTLs.
vi.mock('@lib/cache/client', () => ({
  redis: {
    ttl: async (key: string) => m.store.get(key) ?? -2,
    del: async (key: string) => m.store.delete(key),
    eval: async (
      script: string,
      numKeys: number,
      codeKey: string,
      countKey: string,
      codeLifetime: number,
      cooldown: number,
      maxPerHour: number,
      hourSeconds: number
    ) => {
      m.evalSpy(
        script,
        numKeys,
        codeKey,
        countKey,
        codeLifetime,
        cooldown,
        maxPerHour,
        hourSeconds
      )
      const codeTtl = m.store.get(codeKey) ?? -2
      if (codeTtl > 0) {
        const retryAfter = cooldown - (codeLifetime - codeTtl)
        if (retryAfter > 0) return [0, retryAfter]
      }
      const count = (m.store.get(countKey) ?? 0) + 1
      m.store.set(countKey, count)
      let countTtl = m.ttls.get(countKey) ?? -2
      if (count === 1 || countTtl < 0) {
        countTtl = hourSeconds
        m.ttls.set(countKey, hourSeconds)
      }
      if (count > maxPerHour) {
        return [0, Math.max(1, countTtl)]
      }
      m.store.set(codeKey, codeLifetime)
      return [1, cooldown]
    },
  },
}))

const { emailVerificationService: service } = await import(
  '@auth/services/email-verification'
)

const user = { id: 'u1', email: 'hana@example.com', emailVerified: false }
const verifiedUser = {
  id: 'u1',
  email: 'hana@example.com',
  emailVerified: true,
}
const CODE_KEY = 'auth:email-code:u1'
const COUNT_KEY = 'auth:email-code:count:u1'

beforeEach(() => {
  vi.resetAllMocks()
  m.store.clear()
  m.ttls.clear()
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

  it('allows only one of two concurrent sends via atomic reservation', async () => {
    const results = await Promise.allSettled([
      service.send(user),
      service.send(user),
    ])
    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      code: 'RATE_LIMITED',
    })
    expect(m.sendEmail).toHaveBeenCalledTimes(1)
    expect(m.evalSpy).toHaveBeenCalledTimes(2)
    expect(m.evalSpy.mock.calls[0]?.[0]).toContain('ttl < 0')
  })

  it('does not leave cooldown blocking when hourly limit is exceeded', async () => {
    m.store.set(COUNT_KEY, 5)
    m.ttls.set(COUNT_KEY, 1200)
    await expect(service.send(user)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      retryAfterSeconds: 1200,
    })
    expect(await service.getStatus('u1')).toEqual({
      isSent: false,
      retryAfter: 0,
    })
  })

  it('repairs missing expiry on the hourly counter atomically', async () => {
    m.store.set(COUNT_KEY, 2)
    m.ttls.set(COUNT_KEY, -1)
    expect(await service.send(user)).toBe(60)
    expect(m.ttls.get(COUNT_KEY)).toBe(3600)
  })

  it('short-circuits when the account email is already verified', async () => {
    expect(await service.send(verifiedUser)).toBe(0)
    expect(m.evalSpy).not.toHaveBeenCalled()
    expect(m.createVerificationOTP).not.toHaveBeenCalled()
    expect(m.sendEmail).not.toHaveBeenCalled()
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

  it('short-circuits when the account email is already verified', async () => {
    await expect(
      service.verify(verifiedUser, '000000')
    ).resolves.toBeUndefined()
    expect(m.verifyEmailOTP).not.toHaveBeenCalled()
  })
})
