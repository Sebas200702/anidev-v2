import { formatEstablished } from '@producer/mappers/producer-page'
import type { MagazineRow } from '@producer/repositories/magazine-details'
import type { ProducerRow } from '@producer/types/producer-details-repository-types'
import type { ProducerNameRow } from '@producer/types'

export interface MagazineIdentity {
  nativeName: string | null
  publisher: string | null
  demographic: string | null
  established: string | null
  website: string | null
}

/**
 * Who the magazine is. Its own row wins; before it has one, only what no company
 * can own is read from the shared producer row.
 */
export const magazineIdentity = (
  row: MagazineRow | undefined,
  producer: ProducerRow | undefined,
  names: ProducerNameRow[],
  isShared: boolean
): MagazineIdentity => {
  const stub = isShared ? undefined : producer
  const japanese = isShared
    ? undefined
    : names.find(({ type }) => type === 'Japanese')?.title
  const own = row ?? stub
  return {
    nativeName: own?.nameNative ?? japanese ?? null,
    publisher: own?.publisher ?? null,
    demographic: own?.demographic ?? null,
    established: formatEstablished(row?.established ?? null),
    website: row?.website ?? null,
  }
}
