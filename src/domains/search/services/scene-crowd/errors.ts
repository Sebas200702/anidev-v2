/**
 * Contribution rejections that are not covered by the shared error map (S29).
 *
 * @module domains/search/services/scene-crowd/errors
 */

/** The batch range is not wanted, or the token was already used for it (HTTP 409). */
export class SceneCrowdConflictError extends Error {
  readonly code = 'SCENE_CROWD_CONFLICT'
  constructor(message: string) {
    super(message)
    this.name = 'SceneCrowdConflictError'
  }
}
