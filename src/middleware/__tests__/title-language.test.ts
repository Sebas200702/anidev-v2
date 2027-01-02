import { applyTitleLanguage } from '@middleware/title-language'
import { expect, it } from 'vitest'

const page = () =>
  new Response(
    '<html><a data-title-en="Tom &amp; <b>" data-title-ja="">Romaji</a></html>',
    { headers: { 'content-type': 'text/html' } }
  )

it('writes the chosen title and says which language was drawn', async () => {
  const html = await applyTitleLanguage(page(), 'en').text()
  expect(html).toContain('>Tom &amp; &lt;b></a>')
  expect(html).toContain('data-served-title="en"')
})

it('keeps Romaji when that title is empty or Romaji is chosen', async () => {
  expect(await applyTitleLanguage(page(), 'ja').text()).toContain('>Romaji<')
  expect(await applyTitleLanguage(page(), 'romaji').text()).toContain(
    '>Romaji<'
  )
})
