import { describe, expect, it } from 'vitest'
import { formatMonthYear, localizeValue } from '@shared/i18n/format'

const es = (value: string) => localizeValue('es-419', value)

describe('formatMonthYear', () => {
  it('names the month in the language, in UTC', () => {
    const date = new Date('1998-04-01T00:00:00Z')
    expect(formatMonthYear('en', date)).toBe('Apr 1998')
    expect(formatMonthYear('es-419', date)).toBe('abr 1998')
  })
})

describe('localizeValue', () => {
  it('translates seasons and date ranges built in English', () => {
    expect(es('Fall 2002')).toBe('Otoño 2002')
    expect(es('Apr 1998 – Apr 1999')).toBe('abr 1998 – abr 1999')
    // ICU versions abbreviate September as `sep` or `sept`.
    expect(es('Sep 1999 – present')).toMatch(/^sept? 1999 – hoy$/)
    expect(es('Apr 2027 (day TBA)')).toBe('abr 2027 (día por confirmar)')
    expect(es('2027 (date TBA)')).toBe('2027 (fecha por confirmar)')
  })

  it('translates each part of a joined value', () => {
    expect(es('TV · 12 episodes · 2002')).toBe('TV · 12 episodios · 2002')
    expect(es('220 · 23 min per ep')).toBe('220 · 23 min por ep.')
    expect(es('700 · 72 volumes')).toBe('700 · 72 volúmenes')
  })

  it('leaves English and unknown text as written', () => {
    expect(localizeValue('en', 'Fall 2002')).toBe('Fall 2002')
    expect(es('Studio Pierrot')).toBe('Studio Pierrot')
  })
})
