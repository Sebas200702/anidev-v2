/**
 * Verifies People schemas accept optional/nullable title variants and People
 * work components emit `data-title-en` and `data-title-ja`.
 *
 * @module domains/people/__tests__/components/people-title-language
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { characterAppearanceSchema } from '@people/schemas/character-schema'
import {
  personCreditSchema,
  personVoiceSchema,
} from '@people/schemas/person-schema'

const read = (relativePath: string) =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8')

const workCard = read('src/domains/people/components/work-card/work-card.astro')
const roleCard = read('src/domains/people/components/role-card/role-card.astro')
const creditRow = read(
  'src/domains/people/components/credit-row/credit-row.astro'
)

describe('People schemas title language variants', () => {
  it('accepts titleEnglish and titleJapanese as string, null, or omitted on characterAppearanceSchema', () => {
    const base = {
      medium: 'anime' as const,
      malId: 1,
      title: 'Sousou no Frieren',
      role: 'Main' as const,
      imageUrl: '/media/anime/1/poster/large',
    }
    expect(characterAppearanceSchema.parse(base)).toEqual(base)
    expect(
      characterAppearanceSchema.parse({
        ...base,
        titleEnglish: "Frieren: Beyond Journey's End",
        titleJapanese: '葬送のフリーレン',
      })
    ).toMatchObject({
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
    })
    expect(
      characterAppearanceSchema.parse({
        ...base,
        titleEnglish: null,
        titleJapanese: null,
      })
    ).toMatchObject({ titleEnglish: null, titleJapanese: null })
  })

  it('accepts titleEnglish and titleJapanese as string, null, or omitted on personVoiceSchema', () => {
    const base = {
      character: {
        malId: 10,
        name: 'Frieren',
        imageUrl: '/media/character/10',
      },
      language: 'Japanese',
      anime: [
        {
          malId: 1,
          title: 'Sousou no Frieren',
          imageUrl: '/media/anime/1/poster/large',
          role: 'Main' as const,
        },
      ],
    }
    expect(personVoiceSchema.parse(base)).toEqual(base)
    expect(
      personVoiceSchema.parse({
        ...base,
        anime: [
          {
            ...base.anime[0],
            titleEnglish: "Frieren: Beyond Journey's End",
            titleJapanese: '葬送のフリーレン',
          },
        ],
      }).anime[0]
    ).toMatchObject({
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
    })
  })

  it('accepts titleEnglish and titleJapanese as string, null, or omitted on personCreditSchema', () => {
    const base = {
      medium: 'anime' as const,
      malId: 1,
      title: 'Sousou no Frieren',
      imageUrl: '/media/anime/1/poster/large',
      year: 2023,
      score: 9.3,
      positions: ['Director'],
    }
    expect(personCreditSchema.parse(base)).toEqual(base)
    expect(
      personCreditSchema.parse({
        ...base,
        titleEnglish: "Frieren: Beyond Journey's End",
        titleJapanese: '葬送のフリーレン',
      })
    ).toMatchObject({
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
    })
  })
})

describe('People components title language attributes', () => {
  it('emits data-title-en and data-title-ja on WorkCard title', () => {
    expect(workCard).toMatch(
      /<p[\s\S]*?data-title-en=\{work\.titleEnglish \|\| undefined\}/
    )
    expect(workCard).toMatch(
      /<p[\s\S]*?data-title-ja=\{work\.titleJapanese \|\| undefined\}/
    )
  })

  it('emits data-title-en and data-title-ja on a dedicated title span in RoleCard', () => {
    expect(roleCard).toMatch(
      /<span[\s\S]*?data-title-en=\{firstAnime\.titleEnglish \|\| undefined\}/
    )
    expect(roleCard).toMatch(
      /<span[\s\S]*?data-title-ja=\{firstAnime\.titleJapanese \|\| undefined\}/
    )
  })

  it('emits data-title-en and data-title-ja on CreditRow title', () => {
    expect(creditRow).toMatch(
      /<span[\s\S]*?data-title-en=\{credit\.titleEnglish \|\| undefined\}/
    )
    expect(creditRow).toMatch(
      /<span[\s\S]*?data-title-ja=\{credit\.titleJapanese \|\| undefined\}/
    )
  })
})
