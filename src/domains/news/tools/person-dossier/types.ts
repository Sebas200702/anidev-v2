/**
 * @module domains/news/tools/person-dossier/types
 */

export interface PersonWork {
  type: 'anime' | 'manga'
  id: number
  title: string
  year: number | null
  role: string
}

export interface PersonDossier {
  name: string
  born: string | null
  died: string | null
  birthplace: string | null
  works: PersonWork[]
}
