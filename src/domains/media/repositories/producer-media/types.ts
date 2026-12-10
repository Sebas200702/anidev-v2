/**
 * @module domains/media/repositories/producer-media/types
 * @remarks Parameter shapes for producer media repository queries.
 */

/** Parameters for filtering producer media by producer ID and media type. */
export interface GetProducerMediaByTypeParams {
  mediaType: string
  producerId: number
}
