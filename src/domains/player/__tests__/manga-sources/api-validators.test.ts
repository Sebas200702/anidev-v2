import {
  parseMangaChaptersData,
  parseMangaPagesData,
} from '@player/manga-sources/api/validators'
import { describe, expect, it } from 'vitest'

const validChapter = {
  id: 10,
  number: 1.5,
  language: 'en',
  title: 'Pilot',
  pageCount: 24,
  providers: ['mangadex'],
}

const validChaptersEnvelope = {
  status: 200,
  data: {
    chapters: [validChapter],
    languages: [{ language: 'en', count: 1 }],
    pending: false,
  },
}

const validPagesEnvelope = {
  status: 200,
  data: {
    chapter: { id: 10, number: 1.5, language: 'en' },
    provider: 'mangadex',
    pages: [{ index: 0, url: '/api/manga/image/tok' }],
  },
}

describe('parseMangaChaptersData', () => {
  it('accepts a valid chapters envelope with optional and nullable fields', () => {
    const payload = {
      status: 200,
      meta: { cached: true },
      data: {
        chapters: [
          {
            ...validChapter,
            title: null,
            pageCount: null,
            volume: 2,
            publishedAt: '2026-01-01T00:00:00Z',
            thumbnailUrl: '/thumb.jpg',
          },
          {
            ...validChapter,
            id: 11,
            volume: null,
            publishedAt: null,
          },
        ],
        languages: [{ language: 'en', count: 2 }],
        pending: true,
      },
    }
    expect(parseMangaChaptersData(payload)).toEqual(payload.data)
  })

  it.each([
    ['null', null],
    ['array', []],
    ['non-integer status', { ...validChaptersEnvelope, status: 200.5 }],
    ['missing status', { data: validChaptersEnvelope.data }],
    ['invalid error field', { ...validChaptersEnvelope, error: 42 }],
    ['invalid code field', { ...validChaptersEnvelope, code: false }],
    ['invalid meta field', { ...validChaptersEnvelope, meta: 'bad' }],
    ['null data', { status: 200, data: null }],
    [
      'non-boolean pending',
      {
        status: 200,
        data: { ...validChaptersEnvelope.data, pending: 'no' },
      },
    ],
    [
      'NaN chapter id',
      {
        status: 200,
        data: {
          ...validChaptersEnvelope.data,
          chapters: [{ ...validChapter, id: Number.NaN }],
        },
      },
    ],
    [
      'non-string provider entry',
      {
        status: 200,
        data: {
          ...validChaptersEnvelope.data,
          chapters: [{ ...validChapter, providers: [123] }],
        },
      },
    ],
    [
      'invalid thumbnailUrl type',
      {
        status: 200,
        data: {
          ...validChaptersEnvelope.data,
          chapters: [{ ...validChapter, thumbnailUrl: null }],
        },
      },
    ],
    [
      'invalid language count',
      {
        status: 200,
        data: {
          ...validChaptersEnvelope.data,
          languages: [{ language: 'en', count: '1' }],
        },
      },
    ],
  ])('rejects %s', (_label, input) => {
    expect(parseMangaChaptersData(input)).toBeNull()
  })
})

describe('parseMangaPagesData', () => {
  it('accepts valid pages envelopes with and without chapter summary', () => {
    expect(parseMangaPagesData(validPagesEnvelope)).toEqual(
      validPagesEnvelope.data
    )
    const minimal = {
      status: 200,
      data: { provider: null, pages: [] },
    }
    expect(parseMangaPagesData(minimal)).toEqual(minimal.data)
    const textPayload = {
      status: 200,
      data: {
        chapter: { id: 10, number: 1, language: 'en' },
        provider: 'freewebnovel',
        providers: ['freewebnovel', 'novelfull'],
        format: 'text',
        pages: [],
        text: ['First paragraph.', 'Second paragraph.'],
      },
    }
    expect(parseMangaPagesData(textPayload)).toEqual(textPayload.data)
  })

  it.each([
    ['null', null],
    ['null data', { status: 200, data: null }],
    ['non-integer status', { ...validPagesEnvelope, status: '200' }],
    [
      'invalid chapter summary',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          chapter: { id: '10', number: 1, language: 'en' },
        },
      },
    ],
    [
      'invalid provider',
      {
        status: 200,
        data: { ...validPagesEnvelope.data, provider: 123 },
      },
    ],
    [
      'non-finite page index',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          pages: [{ index: Number.POSITIVE_INFINITY, url: '/a' }],
        },
      },
    ],
    [
      'missing page url',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          pages: [{ index: 0 }],
        },
      },
    ],
    [
      'invalid format',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          format: 'audio',
        },
      },
    ],
    [
      'non-string text paragraph',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          format: 'text',
          text: ['ok', 123],
        },
      },
    ],
    [
      'invalid providers list',
      {
        status: 200,
        data: {
          ...validPagesEnvelope.data,
          providers: ['mangadex', 99],
        },
      },
    ],
  ])('rejects %s', (_label, input) => {
    expect(parseMangaPagesData(input)).toBeNull()
  })
})
