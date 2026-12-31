import { describe, expect, it } from 'vitest'
import { searchParamsToObject } from '@shared/http/search-params-util'

describe('searchParamsToObject', () => {
  it('keeps single keys as strings and repeated keys as arrays', () => {
    const params = new URLSearchParams('a=1&genre=Action&genre=Comedy&b=')
    expect(searchParamsToObject(params)).toEqual({
      a: '1',
      genre: ['Action', 'Comedy'],
      b: '',
    })
  })

  it('returns an empty object without params', () => {
    expect(searchParamsToObject(new URLSearchParams())).toEqual({})
  })

  it('keeps __proto__ as a plain key instead of replacing the prototype', () => {
    const params = new URLSearchParams('__proto__=a&__proto__=b')
    const result = searchParamsToObject(params)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
  })
})
