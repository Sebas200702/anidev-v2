/**
 * Rate-limit windows and per-bucket ceilings.
 *
 * @module middleware/rate-limit/constants
 */

export const REQUEST_LIMIT_WINDOW_SECONDS = 60
export const GENERAL_RATE_LIMIT = 60
export const AUTH_RATE_LIMIT = 10
/**
 * Strict `/media` budget (`rl:media:<ip>`): spent only by work that reaches
 * the origin/optimizer (cache misses, streamed media) or is rejected (`400`).
 */
export const MEDIA_RATE_LIMIT = 300
/**
 * Loose `/media` ceiling (`rl:media-hit:<ip>`) enforced in-process by the
 * middleware on every media request, so a flood of cheap cache hits stays
 * bounded without per-image Redis round-trips.
 */
export const MEDIA_CACHE_HIT_RATE_LIMIT = 3000
/** Maximum distinct keys tracked by the in-process rate limiter before eviction. */
export const MEMORY_RATE_LIMIT_MAX_ENTRIES = 10_000
export const UPLOAD_RATE_LIMIT = 10
/**
 * List imports (`rl:import:<ip>` in the middleware, `rl:import:user:<id>` in
 * the route): each one fans out to a third-party API.
 */
export const IMPORT_RATE_LIMIT = 5
/** Profile image uploads: `PUT /api/user/:userId/avatar|banner`. */
export const UPLOAD_PATH = /^\/api\/user\/[^/]+\/(avatar|banner)\/?$/
/** List import: `POST /api/user/lists/import` (with or without trailing slash). */
export const IMPORT_PATH = /^\/api\/user\/lists\/import\/?$/
/** Playback failure reports (`rl:stream-fail:<ip>`): one `INCR` per call. */
export const STREAM_FAILURE_RATE_LIMIT = 20
/** Failure report: `POST /api/stream/failures` (with or without trailing slash). */
export const STREAM_FAILURE_PATH = /^\/api\/stream\/failures\/?$/
/**
 * Manga page images (`rl:manga-img:<ip>`): a chapter is dozens of image
 * requests, so they get a high bucket apart from the general API budget.
 */
export const MANGA_IMAGE_RATE_LIMIT = 600
/** Manga page image: `GET /api/manga/image/:token`. */
export const MANGA_IMAGE_PATH = '/api/manga/image/'
/**
 * Manga page thumbnails (`rl:manga-thumb:<ip>`): one redirect per "continue
 * reading" card, apart from the image bucket because each can reach a provider.
 */
export const MANGA_THUMB_RATE_LIMIT = 120
/** Manga page thumbnail redirect: `GET /api/manga/:malId/page-thumb`. */
export const MANGA_PAGE_THUMB_PATH = /^\/api\/manga\/\d+\/page-thumb\/?$/
/**
 * Party rooms (`rl:party:<ip>`): commands, heartbeats and SSE reconnects of
 * every member behind one address, apart from the general API budget.
 */
export const PARTY_RATE_LIMIT = 300
/** Party room API: `/api/party-rooms` and everything below it. */
export const PARTY_PATH = '/api/party-rooms'
/** Password strength meter: one request per pause while typing. */
export const PASSWORD_STRENGTH_RATE_LIMIT = 60
export const PASSWORD_STRENGTH_PATH = '/api/auth/password-strength'
/** Codes that sign a TV in: asked for or approved (`rl:device:<ip>`). */
export const DEVICE_CODE_RATE_LIMIT = 10
/**
 * A TV waiting for its code asks 12 times a minute; a home may have several
 * (`rl:device-poll:<ip>`).
 */
export const DEVICE_POLL_RATE_LIMIT = 40
export const DEVICE_CODE_PATH = '/api/auth/device'
export const DEVICE_POLL_PATH = '/api/auth/device/session'
/** Email verification codes, sent or checked (`rl:verify-email:<ip>`). */
export const VERIFY_EMAIL_RATE_LIMIT = 10
export const VERIFY_EMAIL_PATH = '/api/auth/verify-email'
/**
 * Anonymous sign-in (`rl:anon:<ip>`): each call can create a user row, so it
 * has its own strict bucket apart from the credential one.
 */
export const ANONYMOUS_SIGN_IN_RATE_LIMIT = 10
export const ANONYMOUS_SIGN_IN_PATH = '/api/auth/anonymous'
/**
 * CSP violation reports (`rl:csp-report:<ip>`): one browser sends a burst per
 * page view, apart from the general API budget.
 */
export const CSP_REPORT_RATE_LIMIT = 30
/** Violation report: `POST /api/csp-report` (with or without trailing slash). */
export const CSP_REPORT_ROUTE = /^\/api\/csp-report\/?$/
/** Cast receiver reports (`rl:cast-report:<ip>`): a few per TV session. */
export const CAST_REPORT_RATE_LIMIT = 30
/** TV session report: `POST /api/cast-report` (with or without trailing slash). */
export const CAST_REPORT_ROUTE = /^\/api\/cast-report\/?$/
/** Image search (`rl:image-search:<ip>`): each one spends provider quota. */
export const IMAGE_SEARCH_RATE_LIMIT = 10
/** Search: `POST /api/search/image` (with or without trailing slash). */
export const IMAGE_SEARCH_PATH = /^\/api\/search\/image\/?$/
/** Image-search feedback (`rl:image-feedback:<ip>`): each vote is a DB write. */
export const IMAGE_FEEDBACK_RATE_LIMIT = 20
/** Feedback vote: `POST /api/search/image/feedback` (with or without trailing slash). */
export const IMAGE_FEEDBACK_PATH = /^\/api\/search\/image\/feedback\/?$/
/** Image-search feedback per signed-in user (`rl:image-feedback:user:<id>`). */
export const IMAGE_FEEDBACK_USER_RATE_LIMIT = 30
/** Window of the per-user feedback bucket: one hour. */
export const IMAGE_FEEDBACK_USER_WINDOW_SECONDS = 3600
/** Crowd scene session (`rl:scene-session:<ip>`): one DB read per call. */
export const SCENE_SESSION_RATE_LIMIT = 30
/** Session: `POST /api/scene/contribute/session` (with or without trailing slash). */
export const SCENE_SESSION_PATH = /^\/api\/scene\/contribute\/session\/?$/
/** Crowd scene batch (`rl:scene-batch:<ip>`): each one is queued for verification. */
export const SCENE_BATCH_RATE_LIMIT = 20
/** Batch: `POST /api/scene/contribute/batch` (with or without trailing slash). */
export const SCENE_BATCH_PATH = /^\/api\/scene\/contribute\/batch\/?$/
/**
 * News AI actions (`rl:news-ai:<editor id>`): write and rewrite. Charged by
 * the route after the editor check, so it tells an outsider nothing.
 */
export const NEWS_AI_RATE_LIMIT = 6
