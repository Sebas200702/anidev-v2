/**
 * Tests for the CSS value validators.
 *
 * @module shared/utils/__tests__/css-safe
 */
import { describe, expect, it } from 'vitest'
import {
  isSafeAspectRatio,
  isSafeCssColor,
  isSafeCssInterval,
} from '@utils/css-safe'

describe('isSafeAspectRatio', () => {
  it.each(['auto', '16/9', '427 / 600', '1.5/1'])('accepts %s', (value) => {
    expect(isSafeAspectRatio(value)).toBe(true)
  })

  it.each([
    '16/9; background:url(//evil)',
    '1/1}body{display:none',
    'url(x)',
    '',
    'abc',
  ])('rejects %s', (value) => {
    expect(isSafeAspectRatio(value)).toBe(false)
  })
})

describe('isSafeCssColor', () => {
  it.each([
    'surface',
    'surface/60',
    'transparent',
    '#fff',
    '#1a2b3c',
    'rgb(0 0 0 / 50%)',
    'hsl(10, 20%, 30%)',
  ])('accepts %s', (value) => {
    expect(isSafeCssColor(value)).toBe(true)
  })

  it.each([
    'red;background:url(//evil)',
    'rgb(0,0,0);x:y',
    'url(//evil)',
    'rgb(url(//evil))',
    '}a{b:c',
    '',
  ])('rejects %s', (value) => {
    expect(isSafeCssColor(value)).toBe(false)
  })
})

describe('isSafeCssInterval', () => {
  it.each(['30%', '12px', '0.5rem', '40'])('accepts %s', (value) => {
    expect(isSafeCssInterval(value)).toBe(true)
  })

  it.each(['30%;x:y', 'calc(1px)', 'url(x)', ''])('rejects %s', (value) => {
    expect(isSafeCssInterval(value)).toBe(false)
  })
})
