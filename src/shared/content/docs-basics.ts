/**
 * Docs page sections about conventions: envelope, errors, limits, caching.
 *
 * @module shared/content/docs-basics
 */
import type { ContentSection } from '@components/prose'
import { API_BASE_URL } from './constants'

export const DOCS_BASICS_SECTIONS: readonly ContentSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    kanji: '概要',
    blocks: [
      {
        type: 'p',
        text: 'The catalog behind AniDev is available as a read-only JSON API. It is public, needs no key and no account, and only the endpoints listed here are covered by this page.',
      },
      { type: 'code', label: 'Base URL', code: API_BASE_URL },
      {
        type: 'note',
        text: 'The API is provided as is, without any uptime guarantee, and can change. Be kind with it: cache what you fetch and stay inside the rate limit.',
      },
    ],
  },
  {
    id: 'response-envelope',
    title: 'Response envelope',
    kanji: '応答',
    blocks: [
      {
        type: 'p',
        text: 'Every response is JSON with the same shape. On success `data` holds the payload; on failure `data` is `null` and `error` and `code` explain why.',
      },
      {
        type: 'code',
        label: 'GET /api/health',
        code: '{\n  "data": { "status": "ok" },\n  "status": 200,\n  "meta": {}\n}',
      },
      {
        type: 'table',
        caption: 'Envelope fields',
        head: ['Field', 'Description'],
        rows: [
          ['`data`', 'The payload, or `null` when the request failed.'],
          ['`status`', 'The HTTP status, repeated in the body.'],
          ['`error`', 'Human-readable message (failures only).'],
          ['`code`', 'Stable error code you can branch on (failures only).'],
          [
            '`meta`',
            'Pagination (`page`, `total`, `hasNext`) or extra details.',
          ],
        ],
      },
    ],
  },
  {
    id: 'errors',
    title: 'Errors',
    kanji: '失敗',
    blocks: [
      {
        type: 'table',
        caption: 'Common error codes',
        head: ['Status', 'Code', 'Meaning'],
        rows: [
          [
            '400',
            '`VALIDATION_ERROR`',
            'A query parameter is missing or invalid.',
          ],
          [
            '404',
            '`ANIME_NOT_FOUND`',
            'No such anime. Other resources have their own `*_NOT_FOUND` code.',
          ],
          [
            '429',
            '`RATE_LIMITED`',
            'Too many requests; wait for `Retry-After` seconds.',
          ],
          ['500', '`DB_ERROR`', 'The database failed. Retry later.'],
          [
            '503',
            '`EXTERNAL_API_ERROR`',
            'An upstream service failed or timed out.',
          ],
        ],
      },
    ],
  },
  {
    id: 'rate-limits',
    title: 'Rate limits',
    kanji: '制限',
    blocks: [
      {
        type: 'p',
        text: 'Limits apply per IP address in one-minute windows. Going over answers `429` with a `Retry-After` header.',
      },
      {
        type: 'table',
        caption: 'Rate limits per minute',
        head: ['Scope', 'Limit'],
        rows: [
          ['General API', '60 requests'],
          ['Manga page images', '600 requests'],
          [
            'Optimized images (`/media`)',
            '300 cache misses (cache hits are limited at 3000)',
          ],
        ],
      },
    ],
  },
  {
    id: 'caching',
    title: 'Caching',
    kanji: '保存',
    blocks: [
      {
        type: 'p',
        text: 'Catalog responses that do not depend on who asks are marked `Cache-Control: public` and may be served from a CDN. Honor the header instead of polling: browsers keep listings for about a minute and detail pages for about five, and the CDN may keep them longer. Error responses are not cached.',
      },
    ],
  },
]
