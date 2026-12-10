/**
 * Tests for {@link getStatusColor} and {@link getStatusDotClass}.
 *
 * @module shared/__tests__/utils/get-status-color
 * @remarks
 * Locks the anime mapping the cards already use and the manga statuses the
 * shared vocabulary added on top.
 */
import { describe, expect, it } from 'vitest'
import { getStatusColor, getStatusDotClass } from '@utils/get-status-color'

describe('getStatusColor', () => {
  it.each([
    ['Currently Airing', 'success'],
    ['currently airing', 'success'],
    ['Finished Airing', 'editorial-accent'],
    ['Not yet aired', 'warning'],
    ['currently_publishing', 'success'],
    ['on_hiatus', 'warning'],
    ['CANCELLED', 'danger'],
    ['Whatever', 'on-surface-muted'],
  ])('maps %j to %j', (status, token) => {
    expect(getStatusColor(status)).toBe(token)
  })
})

describe('getStatusDotClass', () => {
  it.each([
    ['Currently Airing', 'bg-success'],
    ['Finished Airing', 'bg-editorial-accent'],
    ['Not yet aired', 'bg-warning'],
    ['discontinued', 'bg-danger'],
    ['Whatever', 'bg-on-surface-muted'],
  ])('maps %j to %j', (status, className) => {
    expect(getStatusDotClass(status)).toBe(className)
  })
})
