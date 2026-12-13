/**
 * Unit tests for the sleep timer rules.
 *
 * @module domains/player/__tests__/utils/sleep-timer
 */
import {
  createTimedSleep,
  formatSleepRemaining,
  getSleepLabel,
  getSleepStatus,
  shouldStopAtEnd,
} from '@player/utils/sleep-timer'
import { describe, expect, it } from 'vitest'

describe('getSleepStatus', () => {
  const mode = createTimedSleep(30, 0)

  it('runs silently until 30 s before the end', () => {
    expect(getSleepStatus(mode, 0)).toEqual({
      phase: 'running',
      remainingMs: 1_800_000,
      gain: 1,
    })
  })

  it('warns in the last 30 s without touching the volume', () => {
    const status = getSleepStatus(mode, 1_800_000 - 25_000)
    expect(status.phase).toBe('warning')
    expect(status.gain).toBe(1)
  })

  it('fades over the last 20 s', () => {
    const status = getSleepStatus(mode, 1_800_000 - 10_000)
    expect(status.phase).toBe('fading')
    expect(status.gain).toBeCloseTo(0.5)
  })

  it('is done at the deadline', () => {
    expect(getSleepStatus(mode, 1_800_000)).toEqual({
      phase: 'done',
      remainingMs: 0,
      gain: 0,
    })
  })

  it('never fades the end-of-track modes', () => {
    expect(getSleepStatus({ kind: 'track' }, 5)).toEqual({
      phase: 'running',
      gain: 1,
    })
  })
})

describe('shouldStopAtEnd', () => {
  it('stops after every track in track mode', () => {
    expect(shouldStopAtEnd({ kind: 'track' }, false)).toBe(true)
  })

  it('stops in queue mode only after the last track', () => {
    expect(shouldStopAtEnd({ kind: 'queue' }, false)).toBe(false)
    expect(shouldStopAtEnd({ kind: 'queue' }, true)).toBe(true)
  })

  it('ignores timed and missing modes', () => {
    expect(shouldStopAtEnd(createTimedSleep(15, 0), true)).toBe(false)
    expect(shouldStopAtEnd(undefined, true)).toBe(false)
  })
})

describe('labels', () => {
  it('formats the countdown as m:ss', () => {
    expect(formatSleepRemaining(24 * 60_000 + 10_000)).toBe('24:10')
    expect(formatSleepRemaining(900)).toBe('0:01')
  })

  it('words every mode', () => {
    expect(getSleepLabel(undefined, 0)).toBe('Apagado')
    expect(getSleepLabel({ kind: 'track' }, 0)).toBe('Fin de la pista')
    expect(getSleepLabel({ kind: 'queue' }, 0)).toBe('Fin de la cola')
    expect(getSleepLabel(createTimedSleep(15, 0), 0)).toBe('15:00')
  })
})
