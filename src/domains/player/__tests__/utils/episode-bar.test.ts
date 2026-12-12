import {
  buildDetail,
  buildHeadline,
  chapterLabel,
  languageTicket,
  qualityTicket,
} from '@player/utils/episode-bar'
import { describe, expect, it } from 'vitest'

describe('episode bar text', () => {
  it('names skippable chapters in Spanish', () => {
    expect(chapterLabel('Opening')).toBe('Apertura')
    expect(chapterLabel('Part A')).toBeUndefined()
  })

  it('formats the ticket values', () => {
    expect(languageTicket({ kind: 'sub', language: 'es-419' })).toBe('SUB · ES')
    expect(languageTicket(undefined)).toBe('—')
    expect(qualityTicket('auto')).toBe('AUTO')
    expect(qualityTicket(720)).toBe('720P')
  })

  it('builds the headline', () => {
    expect(buildHeadline(3, 'Un viaje', 'Frieren')).toBe(
      'Frieren · E03 — Un viaje'
    )
  })

  it('prefers state, then the segment jump, then the next episode', () => {
    const base = { status: 'playing', isBuffering: false, height: 1080 }
    expect(buildDetail({ ...base, status: 'paused' })).toBe('En pausa')
    expect(buildDetail({ ...base, isBuffering: true })).toBe(
      'Cargando… · 1080P'
    )
    expect(
      buildDetail({ ...base, segment: { title: 'Opening', end: 96 } })
    ).toBe('Apertura · saltar a 01:36')
    expect(buildDetail({ ...base, nextTitle: 'Ep. 4' })).toBe(
      'Siguiente · Ep. 4'
    )
    expect(buildDetail(base)).toBeUndefined()
  })
})
