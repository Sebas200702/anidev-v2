/**
 * Learned image-hash repository (S14): reads for the hash layer and writes
 * for write-back and user feedback.
 *
 * @module domains/search/repositories/learned-image-hash/repository
 */
import { learnedReads } from './reads'
import { learnedWrites } from './writes'

/** Repository for the learned memory of the image search. */
export const learnedImageHashRepository = {
  ...learnedReads,
  ...learnedWrites,
}
