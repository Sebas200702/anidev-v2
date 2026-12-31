/**
 * The results of the catalog search as the options of the entry picker. Pure.
 *
 * @module domains/news/components/review-pickers/entry-options
 */
export type Catalog = 'anime' | 'manga' | 'staff'

export interface Card {
  malId: number
  title?: string
  name?: string
  type?: string | null
  year?: number | null
  birthday?: string | null
  imageUrl?: string | null
  smallImageUrl?: string | null
}

export interface EntryOption {
  /** `type:id`, as the entry radios. */
  value: string
  name: string
  meta: string
  image: string
}

const FALLBACK = { anime: 'Anime', manga: 'Manga', staff: 'Person' }

export const toOptions = (catalog: Catalog, cards: Card[]): EntryOption[] =>
  cards.map((card) => {
    const born = card.birthday && `born ${card.birthday.slice(0, 4)}`
    const type = card.type || FALLBACK[catalog]
    return {
      value: `${catalog}:${card.malId}`,
      name: card.title ?? card.name ?? '',
      meta: [type, catalog === 'staff' ? born : card.year]
        .filter(Boolean)
        .join(' · '),
      image: card.smallImageUrl ?? card.imageUrl ?? '',
    }
  })
