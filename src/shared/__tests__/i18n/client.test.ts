// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { followPageLocale, readMessages } from '@shared/i18n/client'

const english = { hello: 'Hello' }

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.lang = ''
})

describe('readMessages', () => {
  it('reads the dictionary the server embedded for this language', () => {
    document.body.innerHTML =
      '<script type="application/json" data-messages="x">{"hello":"Hola"}</script>'
    expect(readMessages('x', english).hello).toBe('Hola')
  })

  it('falls back to English without one', () => {
    expect(readMessages('x', english).hello).toBe('Hello')
  })
})

describe('followPageLocale', () => {
  const press = (html: string) => {
    document.body.innerHTML = html
    const link = document.querySelector('a') as HTMLAnchorElement
    link.addEventListener('click', (event) => event.preventDefault())
    link.click()
    return link.getAttribute('href')
  }

  it('prefixes links built in the browser, once', () => {
    document.documentElement.lang = 'es-419'
    followPageLocale(document)
    expect(press('<a href="/anime/1">x</a>')).toBe('/es/anime/1')
    expect(press('<a href="/es/anime/1">x</a>')).toBe('/es/anime/1')
    expect(press('<a href="/about" hreflang="en">x</a>')).toBe('/about')
  })
})
