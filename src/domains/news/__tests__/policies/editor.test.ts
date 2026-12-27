import { beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  NEWS_EDITOR_IDS: undefined as string | undefined,
}))
vi.mock('@config/env', () => ({ env }))

const { editorIdOf } = await import('@news/policies/editor')

const user = (id: string, isAnonymous = false) =>
  ({ user: { id, isAnonymous } }) as unknown as App.Locals

describe('editorIdOf', () => {
  beforeEach(() => {
    env.NEWS_EDITOR_IDS = ' ed-1 , ed-2 ,'
  })

  it('knows a listed account', () => {
    expect(editorIdOf(user('ed-1'))).toBe('ed-1')
    expect(editorIdOf(user('ed-2'))).toBe('ed-2')
  })

  it.each([
    ['signed out', { user: null } as unknown as App.Locals],
    ['an anonymous session with a listed id', user('ed-1', true)],
    ['another account', user('someone')],
    ['an empty id', user('')],
    ['part of a listed id', user('ed')],
  ])('refuses %s', (_, locals) => {
    expect(editorIdOf(locals)).toBeNull()
  })

  it.each([undefined, '', ' , '])('has no editor for the list %j', (list) => {
    env.NEWS_EDITOR_IDS = list
    expect(editorIdOf(user('ed-1'))).toBeNull()
    expect(editorIdOf(user(''))).toBeNull()
  })
})
