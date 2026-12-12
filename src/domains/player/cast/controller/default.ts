/**
 * The cast controller of this page.
 *
 * @module domains/player/cast/controller/default
 */
import { createCastController } from './service'

/** Shared controller: one per page, like the player store. */
export const castController = createCastController()
