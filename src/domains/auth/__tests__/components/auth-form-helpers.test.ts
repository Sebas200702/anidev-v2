import { describe, expect, it } from 'vitest'
import {
  describePassword,
  getAuthErrorMessage,
  validateAuthFields,
} from '@auth/components/auth-form/helpers'

const valid = { name: 'Hana', email: 'hana@example.com', password: 'sakura12' }

describe('validateAuthFields', () => {
  it('accepts complete values', () => {
    expect(validateAuthFields('register', valid)).toEqual({})
  })

  it('names each invalid field', () => {
    const errors = validateAuthFields('register', {
      name: '  ',
      email: 'hana@',
      password: 'sakur',
    })
    expect(Object.keys(errors)).toEqual(['name', 'email', 'password'])
  })

  it('does not ask for a name when signing in', () => {
    expect(validateAuthFields('login', { ...valid, name: '' })).toEqual({})
  })
})

describe('getAuthErrorMessage', () => {
  it('tells apart credentials, rate limit and an unknown failure', () => {
    const messages = [
      getAuthErrorMessage('login', 'AUTH_INVALID_TOKEN'),
      getAuthErrorMessage('login', 'RATE_LIMITED'),
      getAuthErrorMessage('login', undefined),
    ]
    expect(new Set(messages).size).toBe(3)
  })

  it('never says whether the email is already registered', () => {
    const message = getAuthErrorMessage('register', 'VALIDATION_ERROR')
    expect(message).not.toMatch(/already (exists|registered|in use)/i)
  })
})

describe('describePassword', () => {
  it('counts down to the minimum and then settles', () => {
    expect(describePassword('').note).toBe('8 characters minimum')
    expect(describePassword('sakur')).toMatchObject({
      filled: 5,
      isLongEnough: false,
      note: '3 more to go',
      count: '05 / 08',
    })
    expect(describePassword('sakura123').isLongEnough).toBe(true)
  })
})
