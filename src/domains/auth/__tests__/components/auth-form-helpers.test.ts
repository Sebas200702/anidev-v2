import { describe, expect, it } from 'vitest'
import {
  describePassword,
  getAuthErrorMessage,
  validateAuthFields,
} from '@auth/components/auth-form/helpers'

const valid = {
  name: 'Hana',
  email: 'hana@example.com',
  password: 'sakura-en-kioto',
  confirmPassword: 'sakura-en-kioto',
}

describe('validateAuthFields', () => {
  it('accepts complete values', () => {
    expect(validateAuthFields('register', valid)).toEqual({})
  })

  it('names each invalid field', () => {
    const errors = validateAuthFields('register', {
      name: '  ',
      email: 'hana@',
      password: 'sakur',
      confirmPassword: '',
    })
    expect(Object.keys(errors)).toEqual([
      'name',
      'email',
      'password',
      'confirmPassword',
    ])
  })

  it('asks for the same password twice', () => {
    const confirmPassword = 'sakura-en-kiota'
    expect(
      Object.keys(validateAuthFields('register', { ...valid, confirmPassword }))
    ).toEqual(['confirmPassword'])
  })

  it('asks only for email and password when signing in', () => {
    const values = { ...valid, name: '', confirmPassword: '' }
    expect(validateAuthFields('login', values)).toEqual({})
  })

  it('lets an older, shorter password sign in', () => {
    const values = { ...valid, password: 'sakura12' }
    expect(validateAuthFields('login', values)).toEqual({})
    expect(validateAuthFields('register', values)).toHaveProperty('password')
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
  it('counts up to the minimum length', () => {
    expect(describePassword('').note).toBe('12 characters minimum')
    expect(describePassword('sakur')).toEqual({
      filled: 5,
      isStrong: false,
      label: '05 / 12',
      note: '7 more to go',
    })
  })

  it('then shows the strength, with what to improve', () => {
    const password = 'sakura-en-kioto'
    expect(describePassword(password).isStrong).toBe(false)
    expect(
      describePassword(password, { score: 4, isStrong: true })
    ).toMatchObject({ filled: 12, isStrong: true, label: 'Very strong' })
    expect(
      describePassword(password, { score: 1, isStrong: false, hint: 'Common' })
    ).toEqual({ filled: 3, isStrong: false, label: 'Weak', note: 'Common' })
  })
})
