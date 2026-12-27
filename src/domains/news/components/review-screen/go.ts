/**
 * @module domains/news/components/review-screen/go
 */
import { navigate } from 'astro:transitions/client'

export const reviewHref = (id?: string) =>
  id ? `/news/review/${id}` : '/news/review'

/** What takes the focus once the page is swapped. */
export const focus: { next: 'row' | 'article' | null } = { next: null }

export const goTo = (id?: string) => {
  focus.next = 'article'
  return navigate(reviewHref(id))
}
