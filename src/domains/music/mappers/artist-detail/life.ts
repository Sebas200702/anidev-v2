/**
 * Birth, death and body facts of an artist. A group has none: it is formed,
 * never born, whatever its matched staff row says.
 *
 * @module domains/music/mappers/artist-detail/life
 */
import type { ArtistDetailRow, ArtistInfoRow } from '@music/types'
import { formatPartialDate } from '@people/utils/partial-date'
import type { matchStaff } from './relations'

const BODY_FACTS = new Set(['Birth name', 'Blood type', 'Height'])

const date = (value: string | null | undefined) =>
  formatPartialDate(value, 'short') || null

export const toLife = (
  artist: ArtistDetailRow,
  person: ReturnType<typeof matchStaff>,
  info: ArtistInfoRow[]
) =>
  artist.kind === 'group'
    ? {
        birthday: null,
        deathDate: null,
        info: info.filter(({ label }) => !BODY_FACTS.has(label)),
      }
    : {
        birthday: date(artist.birthday ?? person?.birthday),
        deathDate: date(artist.deathDate ?? person?.deathDate),
        info,
      }
