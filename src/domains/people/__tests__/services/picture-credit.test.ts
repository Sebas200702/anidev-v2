/**
 * @module domains/people/__tests__/services/picture-credit
 */
import { describe, expect, it, vi } from 'vitest'

const resolveMedia = vi.fn()
vi.mock('@media/services/resolve-media', () => ({ resolveMedia }))

const { findPictureCredit } = await import(
  '@people/services/person/picture-credit'
)

const X = 'https://x.com/artist'
const links = [
  { label: 'Website', href: 'https://example.com/' },
  { label: 'X', href: X },
]
const fromX = { src: 'https://pbs.twimg.com/profile_images/1/a.jpg' }

describe('findPictureCredit', () => {
  it('credits the X profile of an X picture', async () => {
    resolveMedia.mockResolvedValue(fromX)
    await expect(findPictureCredit(1, links)).resolves.toBe(X)
  })

  it('credits nothing without a stored X link', async () => {
    resolveMedia.mockResolvedValue(fromX)
    await expect(findPictureCredit(1, links.slice(0, 1))).resolves.toBeNull()
  })

  it('credits nothing for a picture from elsewhere or unreadable', async () => {
    resolveMedia.mockResolvedValue({ src: 'https://s4.anilist.co/a.jpg' })
    await expect(findPictureCredit(1, links)).resolves.toBeNull()
    resolveMedia.mockRejectedValue(new Error('down'))
    await expect(findPictureCredit(1, links)).resolves.toBeNull()
  })
})
