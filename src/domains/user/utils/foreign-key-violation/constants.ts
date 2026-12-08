/**
 * Constants for Postgres foreign key violation detection.
 *
 * @module domains/user/utils/foreign-key-violation/constants
 */
export const PG_FOREIGN_KEY_VIOLATION = '23503'

/** Drizzle names FKs `<table>_<column>_<ref table>_<ref column>_fk`. */
export const ANIME_FK_MARKER = '_anime_id_'
export const EPISODE_FK_MARKER = '_episode_id_'
