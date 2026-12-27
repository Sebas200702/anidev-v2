/** The magazine's own columns the page reads. */
export interface MagazineRow {
  malId: number
  name: string
  nameNative: string | null
  publisher: string | null
  demographic: string | null
  established: string | null
  website: string | null
}
