import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  getMagazineLogo,
  MAGAZINE_LOGO_HERO_CLASS,
  MAGAZINE_LOGOS,
} from '@producer/utils/magazine-logo'

describe('getMagazineLogo', () => {
  it('returns the logo of a magazine by its stored name', () => {
    expect(getMagazineLogo('Afternoon')).toEqual({
      src: '/magazines/afternoon.png',
      width: 628,
      height: 250,
    })
  })

  it('returns null for an unknown magazine', () => {
    expect(getMagazineLogo('Young Ace')).toBeNull()
    expect(getMagazineLogo('toString')).toBeNull()
  })

  it('never matches the studio that shares a magazine id', () => {
    expect(getMagazineLogo('Bones')).toBeNull()
    expect(getMagazineLogo('Studio A-CAT')).toBeNull()
  })

  it('maps only files that exist in public/', () => {
    for (const { src } of Object.values(MAGAZINE_LOGOS)) {
      expect(existsSync(`public${src}`), src).toBe(true)
    }
  })
})

describe('MAGAZINE_LOGO_HERO_CLASS', () => {
  it('reaches the logo image only, never the backdrop of the hero', () => {
    for (const classes of Object.values(MAGAZINE_LOGO_HERO_CLASS)) {
      for (const name of classes.split(' ')) {
        expect(name).toContain("img[src^='/magazines/']")
      }
    }
  })
})
