import { expect, it } from 'vitest'
import { moveViewParam } from '../view-param'

it('moves the parameter to a header and out of the URL', () => {
  const moved = moveViewParam(
    new Request('http://a.test/news?page=2&_view=48.en')
  )
  expect(moved.url).toBe('http://a.test/news?page=2')
  expect(moved.headers.get('x-anidev-view')).toBe('48.en')
  expect(moveViewParam(new Request('http://a.test/?&_view=12.ja')).url).toBe(
    'http://a.test/'
  )
})

it('drops a header a client sent', () => {
  const request = new Request('http://a.test/', {
    headers: { 'x-anidev-view': '48.en' },
  })
  expect(moveViewParam(request).headers.get('x-anidev-view')).toBeNull()
})
