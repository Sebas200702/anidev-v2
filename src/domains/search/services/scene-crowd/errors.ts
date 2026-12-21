/**
 * Contribution rejections that are not covered by the shared error map (S29).
 *
 * @module domains/search/services/scene-crowd/errors
 */

/** Base of the rejections the route turns into a status itself. */
export class SceneCrowdError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string
  ) {
    super(message)
    this.name = 'SceneCrowdError'
  }
}

/** Range not wanted, token/minute already used or pending (HTTP 409). */
export class SceneCrowdConflictError extends SceneCrowdError {
  constructor(message: string) {
    super(message, 409, 'SCENE_CROWD_CONFLICT')
  }
}

/** The queue write failed; nothing was kept (HTTP 503). */
export class SceneCrowdUnavailableError extends SceneCrowdError {
  constructor(message: string) {
    super(message, 503, 'SCENE_CROWD_UNAVAILABLE')
  }
}
