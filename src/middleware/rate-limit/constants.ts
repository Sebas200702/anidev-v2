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
 * Loose `/media` ceiling (`rl:media-hit:<ip>`) enforced by the middleware on
 * every media request, so a flood of cheap cache hits stays bounded.
 */
export const MEDIA_CACHE_HIT_RATE_LIMIT = 3000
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
 * Party rooms (`rl:party:<ip>`): heartbeats, commands and SSE reconnects of
 * every member behind one address, apart from the general API budget.
 */
export const PARTY_RATE_LIMIT = 300
/** Party room API: `/api/party-rooms` and everything below it. */
export const PARTY_PATH = '/api/party-rooms'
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
