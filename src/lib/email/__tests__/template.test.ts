import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'https://anidev.example/' },
}))

const { codeBlock, paragraph, renderEmail } = await import(
  '@lib/email/template'
)

describe('renderEmail', () => {
  const html = renderEmail({
    subject: 'A & B',
    preheader: 'Before',
    image: 'letters.jpg',
    title: '<b>Title</b>',
    blocks: [paragraph('<script>'), codeBlock('482913')],
    safetyNote: 'Note',
  })

  it('escapes every text', () => {
    expect(html).toContain('<title>A &amp; B</title>')
    expect(html).toContain('&lt;b&gt;Title&lt;/b&gt;')
    expect(html).not.toContain('<script>')
  })

  it('keeps the code in one piece, so it can be copied', () => {
    expect(html).toContain('>482913<')
  })

  it('points pictures at the site: mail has no relative paths', () => {
    const sources = [...html.matchAll(/src="([^"]+)"/g)].map(([, src]) => src)
    expect(sources).toContain('https://anidev.example/email/letters.jpg')
    for (const src of sources)
      expect(src).toMatch(/^https:\/\/anidev\.example\//)
  })
})
