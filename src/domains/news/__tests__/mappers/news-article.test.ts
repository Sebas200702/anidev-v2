import { describe, expect, it } from 'vitest'
import { newsArticleRowFixture } from '@news/fixtures'
import { toNewsArticle, toNewsCard } from '@news/mappers/news-article'

describe('news article mapper', () => {
  it('keeps the sources and linked ids, nothing private', () => {
    const article = toNewsArticle({
      ...newsArticleRowFixture,
      approvedBy: 'u1',
      checkFlags: ['x'],
    } as never)
    expect(article.sources).toEqual(newsArticleRowFixture.sources)
    expect(article.entities).toEqual(newsArticleRowFixture.entities)
    expect(article).not.toHaveProperty('approvedBy')
    expect(article).not.toHaveProperty('checkFlags')
  })

  it('refuses a stored body that is not typed blocks', () => {
    expect(() =>
      toNewsArticle({ ...newsArticleRowFixture, body: '<p>x</p>' })
    ).toThrow('Response validation failed')
  })

  it('maps a card without the body', () => {
    const card = toNewsCard({ ...newsArticleRowFixture, mainEntity: null })
    expect(card).not.toHaveProperty('body')
    expect(card.mainEntity).toBeNull()
  })
})
