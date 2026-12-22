import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import { LISTENER_PRESETS, matchPreset } from '@party/policies/presets'
import { describe, expect, it } from 'vitest'

describe('matchPreset', () => {
  it('recognises every quick setup and what a new room starts with', () => {
    for (const { id, levels } of LISTENER_PRESETS)
      expect(matchPreset({ ...levels })).toBe(id)
    expect(matchPreset(DEFAULT_ROLE_PERMISSIONS.listener)).toBe('bring')
  })

  it('is none once a single level changes', () => {
    const levels = {
      ...DEFAULT_ROLE_PERMISSIONS.listener,
      rate: 'ask' as const,
    }
    expect(matchPreset(levels)).toBeUndefined()
  })
})
