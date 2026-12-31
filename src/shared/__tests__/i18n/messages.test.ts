import { describe, expect, it } from 'vitest'
import { defineMessages, format, plural } from '@shared/i18n/messages'

const messages = defineMessages(
  {
    hello: 'Hello {name}',
    titles: { one: '{count} title', other: '{count} titles' },
  },
  {
    'es-419': {
      hello: 'Hola {name}',
      titles: { one: '{count} título', other: '{count} títulos' },
    },
    'pt-BR': {
      hello: 'Olá {name}',
      titles: { one: '{count} título', other: '{count} títulos' },
    },
    fr: {
      hello: 'Bonjour {name}',
      titles: { one: '{count} titre', other: '{count} titres' },
    },
    id: {
      hello: 'Halo {name}',
      titles: { one: '{count} judul', other: '{count} judul' },
    },
    de: {
      hello: 'Hallo {name}',
      titles: { one: '{count} Titel', other: '{count} Titel' },
    },
    it: {
      hello: 'Ciao {name}',
      titles: { one: '{count} titolo', other: '{count} titoli' },
    },
    ja: {
      hello: 'こんにちは{name}',
      titles: { one: '{count}作品', other: '{count}作品' },
    },
  }
)

describe('messages', () => {
  it('picks the language and falls back to English', () => {
    expect(messages('es-419').hello).toBe('Hola {name}')
    expect(messages(undefined).hello).toBe('Hello {name}')
  })

  it('fills placeholders and keeps unknown ones visible', () => {
    expect(format('Hello {name}, {other}', { name: 'Ana' })).toBe(
      'Hello Ana, {other}'
    )
  })

  it('picks the plural form and formats the number for the language', () => {
    expect(plural('es-419', messages('es-419').titles, 1)).toBe('1 título')
    expect(plural('en', messages('en').titles, 1200)).toBe('1,200 titles')
  })
})
