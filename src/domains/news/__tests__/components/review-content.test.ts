// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { readContent } from '@news/components/review-screen/content'

const HTML = `
  <h2 data-field="title"> New <mark>title</mark> </h2>
  <p data-field="standfirst">Summary</p>
  <p data-from="0">First</p>
  <ul><li data-from="1">one</li><li data-from="1">two</li></ul>
  <p data-from="2">  </p>
  <input type="radio" name="entry" value="anime:10" checked />
  <input type="radio" name="opening" value="5" checked />
  <input type="checkbox" name="inline" value="8" checked />
  <input type="checkbox" name="inline" value="9" />
`

describe('readContent', () => {
  it('reads the edited page as the save route takes it', () => {
    const form = document.createElement('form')
    form.dataset.version = 'v1'
    form.innerHTML = HTML

    expect(readContent(form)).toEqual({
      title: 'New title',
      standfirst: 'Summary',
      blocks: [
        { text: 'First', from: 0 },
        { text: 'one\ntwo', from: 1 },
      ],
      entry: { type: 'anime', id: 10 },
      opening: 5,
      inline: [8],
      removed: [],
      version: 'v1',
    })
  })
})

describe('pasted lines', () => {
  it('does not glue the words of two lines together', () => {
    const form = document.createElement('form')
    form.innerHTML = '<p data-from="0">Bold link<br>Heading<br><br></p>'

    expect(readContent(form).blocks).toEqual([
      { text: 'Bold link Heading', from: 0 },
    ])
  })
})
