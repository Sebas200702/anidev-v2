import { describe, expect, it } from 'vitest'
import {
  accentCss,
  contrast,
  readToken,
  readRamp,
} from '@components/design-system/tokens'

const css = `
  --brand-500: #4a89ff;
  --brand-50: #f2f6ff;
  --color-neutral-950: #121212;
  --color-neutral-50: #f6f6f6;
  --color-success: #7fb069;
  --color-brand-50: var(--brand-50);
`

describe('readRamp', () => {
  it('lists a scale from light to dark with its hex values', () => {
    expect(readRamp(css, 'brand')).toEqual([
      { step: 50, hex: '#f2f6ff' },
      { step: 500, hex: '#4a89ff' },
    ])
    expect(readRamp(css, 'neutral').map((s) => s.step)).toEqual([50, 950])
  })
})

describe('readToken', () => {
  it('reads one hex token', () => {
    expect(readToken(css, 'color-success')).toBe('#7fb069')
    expect(readToken(css, 'color-missing')).toBe('')
  })
})

describe('contrast', () => {
  it('measures the WCAG ratio to two decimals, whatever the order', () => {
    expect(contrast('#ffffff', '#000000')).toBe('21.00')
    expect(contrast('#121212', '#f6f6f6')).toBe('17.33')
  })
})

describe('accentCss', () => {
  it('repaints the page while an accent is checked', () => {
    const out = accentCss([{ name: 'Green', color: '#5fbf6b' }], () => ({
      '--color-brand-500': '#5fbf6b',
    }))
    expect(out).toBe(
      ':root:has(#ds-accent-green:checked){--color-brand-500:#5fbf6b}'
    )
  })
})
