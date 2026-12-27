/**
 * @module domains/news/services/news-pages/types
 */
import type { NewsSubject } from '@news/services/news-subjects'
import type { NewsCard } from '@news/types'

export interface NewsStory {
  card: NewsCard
  subject: NewsSubject | null
}
