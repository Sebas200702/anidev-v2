import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  assertPasswordPolicy,
  getPasswordStrength,
} from '@auth/services/password-policy'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const STRONG = 'lantern-orbit-walnut-47'
const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset().mockResolvedValue(new Response(''))
})

describe('getPasswordStrength', () => {
  it.each([
    'short-1',
    'password1234',
    'contraseña12',
    'aaaaaaaaaaaaaa',
    'qwertyuiop12',
  ])('rejects %s', async (password) => {
    expect((await getPasswordStrength(password)).isStrong).toBe(false)
  })

  it('accepts a hard one and lowers it when it is the own name', async () => {
    expect((await getPasswordStrength(STRONG)).isStrong).toBe(true)
    const name = 'Xiomara Quintrell'
    const password = 'xiomaraquintrell1'
    const plain = await getPasswordStrength(password)
    const personal = await getPasswordStrength(password, [name])
    expect(personal.score).toBeLessThan(plain.score)
  })
})

describe('assertPasswordPolicy', () => {
  const breachedAs = (count: number) => {
    const hash = createHash('sha1').update(STRONG).digest('hex').toUpperCase()
    fetchMock.mockResolvedValue(
      new Response(`0000:3\r\n${hash.slice(5)}:${count}\r\n`)
    )
    return hash
  }

  it('rejects a weak password without asking anyone', async () => {
    await expect(assertPasswordPolicy('password1234', [])).rejects.toThrow(
      expect.objectContaining({ code: 'PASSWORD_TOO_WEAK' })
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a breached one, sending five characters of its hash', async () => {
    const hash = breachedAs(12)
    await expect(assertPasswordPolicy(STRONG, [])).rejects.toThrow(
      expect.objectContaining({ code: 'PASSWORD_BREACHED' })
    )
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`
    )
  })

  it('ignores padding and an unreachable service', async () => {
    breachedAs(0)
    await expect(assertPasswordPolicy(STRONG, [])).resolves.toBeUndefined()
    fetchMock.mockRejectedValue(new Error('timeout'))
    await expect(assertPasswordPolicy(STRONG, [])).resolves.toBeUndefined()
  })
})
