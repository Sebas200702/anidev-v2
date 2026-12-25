/**
 * @module release/__tests__/support
 * Shared release fixtures.
 */
import type { Release } from '@scripts/release/discord/types'

export const REPO = 'https://github.com/Sebas200702/anidev-v2'

export const BODY = `## [0.76.0](${REPO}/compare/v0.75.1...v0.76.0) (2026-12-25)


### Features

* **continue:** remove titles from the list and fall back to other artwork ([e50e00c](${REPO}/commit/e50e00c29f578e3c5266024f5651fa0eaf811ba2))


### Bug Fixes

* stop the player on leave ([#12](${REPO}/issues/12)) ([abc1234](${REPO}/commit/abc1234)), closes [#12](${REPO}/issues/12)


### Performance Improvements

* **media:** cache the banner ([abc1235](${REPO}/commit/abc1235))


### Documentation

* **monitoring:** explain CSP warnings ([c3fb2d4](${REPO}/commit/c3fb2d4))


### ⚠ BREAKING CHANGES

* **api:** the old route is gone,
use the new one
`

export const release = (over: Partial<Release> = {}): Release => ({
  tagName: 'v0.76.0',
  body: BODY,
  url: `${REPO}/releases/tag/v0.76.0`,
  publishedAt: '2026-12-25T16:18:42Z',
  ...over,
})

export const TOKEN = 'SECRET-token_123'
export const WEBHOOK = `https://discord.com/api/webhooks/42/${TOKEN}`
