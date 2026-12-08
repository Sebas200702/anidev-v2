import { describe, expect, it } from 'vitest'
import { getForeignKeyTarget } from '@user/utils/foreign-key-violation'

describe('getForeignKeyTarget', () => {
  it('reads the SQLSTATE behind the Drizzle wrapper', () => {
    const error = new Error('failed', {
      cause: { code: '23503', constraint: 'watch_progress_episode_id_x_fk' },
    })
    expect(getForeignKeyTarget(error)).toBe('episode')
  })

  it('tells anime, unknown user FK and other errors apart', () => {
    expect(
      getForeignKeyTarget({
        code: '23503',
        constraint: 'user_anime_list_anime_id_anime_mal_id_fk',
      })
    ).toBe('anime')
    expect(
      getForeignKeyTarget({
        code: '23503',
        constraint: 'user_anime_list_user_id_user_id_fk',
      })
    ).toBe('unknown')
    expect(getForeignKeyTarget({ code: '23505' })).toBeUndefined()
    expect(getForeignKeyTarget('boom')).toBeUndefined()
  })
})
