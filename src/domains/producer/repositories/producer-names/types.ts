/**
 * Row types of the producer names repository.
 *
 * @module domains/producer/repositories/producer-names/types
 */

/** One `producer_title` row with the kind of entity it names. */
export type ProducerNameRow = {
  title: string
  /** `Default`, `Japanese`, `Synonym`, … */
  type: string
  /** The title is the `serialization` of a manga linked to the producer. */
  isMagazine: boolean
}
