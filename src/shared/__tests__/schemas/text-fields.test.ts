import { describe, expect, it } from 'vitest'
import {
  countField,
  emailField,
  idField,
  personNameField,
  pathIdField,
} from '@shared/schemas/text-fields'

describe('text-fields', () => {
  it('rejects NUL and control characters in names', () => {
    expect(personNameField.safeParse('a\u0000b').success).toBe(false)
    expect(personNameField.safeParse('a\nb').success).toBe(false)
    expect(personNameField.safeParse('Ann Lee').success).toBe(true)
  })

  it('caps names at 80 characters', () => {
    expect(personNameField.safeParse('a'.repeat(80)).success).toBe(true)
    expect(personNameField.safeParse('a'.repeat(81)).success).toBe(false)
  })

  it('caps emails at 254 characters', () => {
    const long = `${'a'.repeat(250)}@example.com`
    expect(emailField.safeParse(long).success).toBe(false)
    expect(emailField.safeParse('a@example.com').success).toBe(true)
  })

  it('rejects ids and counters above int32', () => {
    expect(idField.safeParse(2147483647).success).toBe(true)
    expect(idField.safeParse(2147483648).success).toBe(false)
    expect(idField.safeParse(0).success).toBe(false)
    expect(countField.safeParse(2147483648).success).toBe(false)
    expect(countField.safeParse(0).success).toBe(true)
  })

  it('rejects NUL and oversize path ids', () => {
    expect(pathIdField.safeParse('\u0000').success).toBe(false)
    expect(pathIdField.safeParse('a'.repeat(129)).success).toBe(false)
    expect(pathIdField.safeParse('usr_abc123').success).toBe(true)
  })
})
