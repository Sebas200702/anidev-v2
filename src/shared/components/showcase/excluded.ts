/**
 * Component folders deliberately left out of the showcase.
 *
 * @module shared/components/showcase/excluded
 * @remarks
 * A presentational component folder (one holding an `.astro` file) must have a
 * registry entry or be listed here with the reason; the coverage test fails
 * otherwise. Keys are `<owner>/<folder>`, with `shared` for
 * `src/shared/components`.
 *
 * @see {@link module:shared/__tests__/components/showcase/coverage.test}
 */

/** One excluded folder and why it has no playground. */
export interface ShowcaseExclusion {
  folder: string
  reason: string
}

const PAGE =
  'Page composite: needs a full service payload; its parts are showcased on their own'
const PENDING = 'pending T15'
const TV =
  'Sized and focused by the root of TV mode (`:root.tv`), absent here: /tv is its playground'
const EDITOR = 'Private editor UI of the news review queue'

/** Every excluded folder, with its reason. */
export const SHOWCASE_EXCLUDED: readonly ShowcaseExclusion[] = [
  {
    folder: 'player/cast-tv',
    reason:
      'Full screens of the Cast receiver, filled and shown by its runtime on a TV',
  },
  {
    folder: 'shared/messages-data',
    reason: 'Invisible JSON data block that carries text to client scripts',
  },
  {
    folder: 'shared/entity-page',
    reason: `${PAGE} (hero, tabs, sections around slots)`,
  },
  { folder: 'manga/manga-page', reason: PAGE },
  {
    folder: 'settings/control-specimens',
    reason:
      'Still copies of the setting controls for /design-system, which is their playground',
  },
  {
    folder: 'party/create-room',
    reason:
      'Dialog with its own script: nothing shows until the lobby opens it; its permission table is showcased on its own',
  },
  {
    folder: 'party/party-room',
    reason: `${PAGE}; it needs a live room`,
  },
  { folder: 'producer/magazine-page', reason: PAGE },
  {
    folder: 'player/player-page-layout',
    reason: `${PAGE}; the layout wraps a whole player page`,
  },
  { folder: 'settings/settings-page', reason: PAGE },
  {
    folder: 'auth/device-code',
    reason:
      'Asks the server for a real sign-in code as soon as it is on a page',
  },
  {
    folder: 'auth/device-approval',
    reason: 'Answers a real sign-in code of a TV: /link is where it is seen',
  },
  {
    folder: 'auth/auth-screen',
    reason: `${PAGE}; it owns the login and register forms`,
  },
  {
    folder: 'settings/settings-boot',
    reason:
      'Boot script host: renders no visible markup, applies preferences to <html>',
  },
  {
    folder: 'settings/theme-panel',
    reason:
      'Composes the onboarding-theme pickers; the showcase follows the T15 migration of that unit',
  },
  { folder: 'news/review-article', reason: EDITOR },
  { folder: 'news/review-bar', reason: EDITOR },
  { folder: 'news/review-list', reason: EDITOR },
  { folder: 'news/review-note', reason: EDITOR },
  { folder: 'news/review-notice', reason: EDITOR },
  { folder: 'news/review-pickers', reason: EDITOR },
  { folder: 'news/review-screen', reason: EDITOR },
  { folder: 'news/review-text', reason: EDITOR },
  {
    folder: 'news/article-more',
    reason: 'Section of the article page: its cards are showcased on their own',
  },
  { folder: 'search/search-masthead', reason: PAGE },
  { folder: 'search/search-results-section', reason: PAGE },
  { folder: 'search/continue-shelf', reason: PENDING },
  {
    folder: 'search/scene-hash-lab',
    reason:
      'Dev-only lab: needs a playing episode and the scene index to compare against',
  },
  {
    folder: 'search/search-image-fact',
    reason:
      'Needs a stored image-search result (S27); its view builder is unit tested',
  },
  { folder: 'settings/profile-panel', reason: PENDING },
  { folder: 'user/onboarding-closing', reason: PENDING },
  { folder: 'user/onboarding-done', reason: PENDING },
  { folder: 'user/onboarding-verify-email', reason: PENDING },
  { folder: 'tv/tv-blocks', reason: TV },
  { folder: 'tv/tv-card', reason: TV },
  { folder: 'tv/tv-discord', reason: TV },
  { folder: 'tv/tv-search-cta', reason: TV },
  { folder: 'tv/tv-slides', reason: TV },
  { folder: 'tv/tv-tiles', reason: TV },
  { folder: 'tv/tv-chips', reason: TV },
  { folder: 'tv/tv-episode-card', reason: TV },
  { folder: 'tv/tv-hero', reason: TV },
  { folder: 'tv/tv-list-control', reason: TV },
  { folder: 'tv/tv-nav', reason: TV },
  { folder: 'tv/tv-rail', reason: TV },
  { folder: 'tv/tv-rails', reason: TV },
  { folder: 'tv/tv-ranges', reason: TV },
  {
    folder: 'tv/tv-suggestion',
    reason: 'Offer that only its script shows, and only on a television',
  },
]
