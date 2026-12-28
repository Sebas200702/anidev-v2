/**
 * @module domains/media/__tests__/mappers/media-credit
 */
import { describe, expect, it } from 'vitest'
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import { toCommonsCredit, toMediaCredit } from '@media/mappers/media-credit'

const FILE = 'https://commons.wikimedia.org/wiki/File:A.jpg'
const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/'
const row = {
  license: 'CC BY-SA 4.0',
  licenseUrl: BY_SA,
  author: 'Jane Doe',
  filePageUrl: FILE,
}

describe('toMediaCredit', () => {
  it('cleans the author and keeps it short', () => {
    const author = ' <a href="//x">Jane</a>\n\u202E Doe '
    expect(toMediaCredit({ ...row, author })?.author).toBe('Jane Doe')
    const long = toMediaCredit({ ...row, author: 'a'.repeat(300) })?.author
    expect(long).toHaveLength(80)
    expect(long?.endsWith('…')).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    'https://evil.example/by-sa',
    'https://creativecommons.org.evil.example/x',
    'https://user@evil.example@commons.wikimedia.org.evil.example/x',
    '/wiki/File:A.jpg',
  ])('links nothing for %s', (url) => {
    const credit = toMediaCredit({ ...row, licenseUrl: url, filePageUrl: url })
    expect(credit).toMatchObject({ licenseUrl: null, fileUrl: null })
  })

  it('links over https only', () => {
    const licenseUrl = BY_SA.replace('https:', 'http:')
    expect(toMediaCredit({ ...row, licenseUrl })?.licenseUrl).toBe(BY_SA)
  })
})

describe('toCommonsCredit', () => {
  it('credits author, licence and file page', () => {
    expect(toCommonsCredit(row)).toEqual({
      source: 'commons',
      author: 'Jane Doe',
      license: 'CC BY-SA 4.0',
      licenseUrl: BY_SA,
      fileUrl: FILE,
    })
  })

  it.each(['Public domain', 'CC0 1.0', null])(
    'names only Commons for %s',
    (license) => {
      expect(toCommonsCredit({ ...row, license })).toEqual({
        source: 'commons',
        author: null,
        license: null,
        licenseUrl: null,
        fileUrl: FILE,
      })
    }
  )

  it('credits nothing without licence or file page', () => {
    expect(toCommonsCredit({})).toBeNull()
    expect(toCommonsCredit({ license: 'CC0' })).toMatchObject({
      fileUrl: null,
    })
  })
})

describe('mapEntityGallery', () => {
  it('carries the credit of each licensed picture', () => {
    const asset = {
      id: 1,
      mediaType: 'poster',
      src: 'https://upload.wikimedia.org/a.jpg',
      size: null,
    }
    const [item] = mapEntityGallery('staff', 9, [{ ...asset, ...row }])
    expect(item.credit).toMatchObject({ author: 'Jane Doe', fileUrl: FILE })
    expect(mapEntityGallery('staff', 9, [asset])[0]).not.toHaveProperty(
      'credit'
    )
  })
})
