/**
 * Docs page sections listing the public endpoints.
 *
 * @module shared/content/docs-endpoints
 */
import type { ContentSection } from '@components/prose'
import { API_BASE_URL } from './constants'

export const DOCS_ENDPOINT_SECTIONS: readonly ContentSection[] = [
  {
    id: 'anime',
    title: 'Anime',
    kanji: 'アニメ',
    blocks: [
      {
        type: 'table',
        caption: 'Anime endpoints',
        head: ['Endpoint', 'Returns'],
        rows: [
          ['`GET /anime`', 'Filtered, paginated list of anime cards.'],
          [
            '`GET /anime/:malId`',
            'Core details of one anime by MyAnimeList id.',
          ],
          [
            '`GET /anime/:malId/full`',
            'Expanded details: relations, external ids, music themes, alternate titles and taxonomy.',
          ],
          ['`GET /anime/:malId/characters`', 'Characters and voice actors.'],
          ['`GET /anime/:malId/staff`', 'Staff credits.'],
          ['`GET /anime/:malId/episodes`', 'Episode list.'],
          [
            '`GET /anime/carousel`',
            'The themed selection shown on the home page.',
          ],
        ],
      },
      { type: 'h3', text: 'List filters' },
      {
        type: 'p',
        text: '`page` (from 1), `limit` (1 to 100, default 10), `query`, `genre`, `status`, `rating`, `type`, `season`, `year`, `scoreMin`, `scoreMax`, `sort` (`score`, `year`, `title`, `relevance`) and `order` (`asc` or `desc`). Adult-rated titles are excluded.',
      },
      {
        type: 'code',
        label: 'Request',
        code: `curl "${API_BASE_URL}/anime?genre=Action&year=2024&limit=5"`,
      },
    ],
  },
  {
    id: 'search',
    title: 'Search',
    kanji: '検索',
    blocks: [
      {
        type: 'p',
        text: '`GET /search` needs `q` (1 to 100 characters) and takes `type` (`anime`, `manga`, `music`, `characters`, `artists`, `staff`, `studios` or `magazines`, default `anime`), `page` and `limit`. Closest matches come first, then the most popular. `GET /search/trending` lists current trending searches.',
      },
      {
        type: 'code',
        label: 'Request',
        code: `curl "${API_BASE_URL}/search?q=bebop&type=anime"`,
      },
    ],
  },
  {
    id: 'manga-music-people',
    title: 'Manga, music and people',
    kanji: '作品',
    blocks: [
      {
        type: 'table',
        caption: 'Other catalog endpoints',
        head: ['Endpoint', 'Returns'],
        rows: [
          [
            '`GET /manga`, `GET /manga/:malId`',
            'Printed works: list and details.',
          ],
          [
            '`GET /music`, `GET /music/:id`',
            'Opening and ending themes: list and details by internal id.',
          ],
          [
            '`GET /characters?query=`',
            'Character search by name (2 to 100 characters).',
          ],
          ['`GET /characters/:malId`', 'One character.'],
          ['`GET /people/:malId`', 'A person (voice actor or staff).'],
          ['`GET /producers/:malId`', 'A studio or producer.'],
          ['`GET /playlists`', 'Published playlists.'],
        ],
      },
      {
        type: 'code',
        label: 'Request',
        code: `curl "${API_BASE_URL}/characters?query=lelouch"`,
      },
    ],
  },
  {
    id: 'health',
    title: 'Health',
    kanji: '状態',
    blocks: [
      {
        type: 'p',
        text: '`GET /health` answers while the server is up. `GET /health/readiness` also checks its dependencies.',
      },
      { type: 'code', label: 'Request', code: `curl "${API_BASE_URL}/health"` },
    ],
  },
]
