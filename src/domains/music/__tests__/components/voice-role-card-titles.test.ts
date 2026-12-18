/**
 * Verifies Artist VoiceRoleCard wires `data-title-en` and `data-title-ja` on
 * the anime title element (`anime[0]`).
 *
 * @module domains/music/__tests__/components/voice-role-card-titles
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const voiceRoleCard = readFileSync(
  resolve(
    process.cwd(),
    'src/domains/music/components/artist-details/voice-role-card.astro'
  ),
  'utf8'
)

describe('Artist VoiceRoleCard title language attributes', () => {
  it('emits data-title-en and data-title-ja on the anime title span', () => {
    expect(voiceRoleCard).toMatch(
      /<span[\s\S]*?data-title-en=\{firstAnime\.titleEnglish \|\| undefined\}/
    )
    expect(voiceRoleCard).toMatch(
      /<span[\s\S]*?data-title-ja=\{firstAnime\.titleJapanese \|\| undefined\}/
    )
  })
})
