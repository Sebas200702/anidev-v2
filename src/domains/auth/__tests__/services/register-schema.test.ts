import { describe, expect, it } from 'vitest'
import { registerSchema } from '@auth/schemas'

const parse = (body: object) => registerSchema.safeParse({ body })
const ok = {
  email: 'a@example.com',
  password: 'Str0ng-pass-phrase',
  name: 'Ann',
}

describe('registerSchema bounds', () => {
  it('accepts a normal body', () => {
    expect(parse(ok).success).toBe(true)
  })
  it('rejects NUL in the name', () => {
    expect(parse({ ...ok, name: 'a\u0000b' }).success).toBe(false)
  })
  it('rejects a 100,000 character name', () => {
    expect(parse({ ...ok, name: 'a'.repeat(100000) }).success).toBe(false)
  })
  it('rejects a 300 character email', () => {
    expect(parse({ ...ok, email: `${'a'.repeat(290)}@x.io` }).success).toBe(
      false
    )
  })
})
