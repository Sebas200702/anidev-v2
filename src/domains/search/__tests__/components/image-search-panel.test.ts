/**
 * Inline image-search panel of the search bar (S27 b): open/close state,
 * drop, paste and the search that navigates to the results page.
 *
 * @module domains/search/__tests__/components/image-search-panel
 */
import { createDropHandlers } from '@search/components/search-bar/image-search/use-image-drop'
import {
  EMPTY_INPUT_MESSAGE,
  NO_RESULT_PAGE_MESSAGE,
  isOutsidePanel,
  panelReducer,
  readPastedImage,
  searchAndNavigate,
} from '@search/components/search-bar/image-search/panel-logic'
import { imageSearchConfidentFixture as confidentFixture } from '@search/fixtures'
import { describe, expect, it, vi } from 'vitest'

const png = new File(['x'], 'a.png', { type: 'image/png' })
const txt = new File(['x'], 'a.txt', { type: 'text/plain' })
const closed = { open: false, dragging: false }

describe('panelReducer', () => {
  it('toggles open and closed (camera button)', () => {
    const opened = panelReducer(closed, 'toggle')
    expect(opened.open).toBe(true)
    expect(panelReducer(opened, 'toggle')).toEqual(closed)
  })

  it('closes from Esc / outside click and clears the drag state', () => {
    expect(panelReducer({ open: true, dragging: true }, 'close')).toEqual(
      closed
    )
  })

  it('opens in drop-target state when files are dragged over the page', () => {
    expect(panelReducer(closed, 'dragStart')).toEqual({
      open: true,
      dragging: true,
    })
    expect(panelReducer({ open: true, dragging: true }, 'dragEnd')).toEqual({
      open: true,
      dragging: false,
    })
  })
})

describe('isOutsidePanel', () => {
  const inside = { id: 'in' }
  const nodes = [{ contains: (n: unknown) => n === inside }]
  it('is false for a target inside the panel or the trigger', () => {
    expect(isOutsidePanel(inside, nodes)).toBe(false)
  })
  it('is true for any other target', () => {
    expect(isOutsidePanel({ id: 'out' }, nodes)).toBe(true)
  })
})

describe('drop on the page', () => {
  const dropEvent = (files: File[]) => ({
    preventDefault: vi.fn(),
    dataTransfer: { files, types: ['Files'], dropEffect: 'none' },
  })

  it('searches the dropped image immediately', () => {
    const onFile = vi.fn()
    const handlers = createDropHandlers({
      setDragging: vi.fn(),
      onFile,
      onReject: vi.fn(),
    })
    handlers.onDrop(dropEvent([png]))
    expect(onFile).toHaveBeenCalledWith(png)
  })

  it('rejects a non-image drop with a message and no search', () => {
    const onFile = vi.fn()
    const onReject = vi.fn()
    const handlers = createDropHandlers({
      setDragging: vi.fn(),
      onFile,
      onReject,
    })
    handlers.onDrop(dropEvent([txt]))
    expect(onFile).not.toHaveBeenCalled()
    expect(onReject).toHaveBeenCalledWith(expect.stringContaining('image'))
  })
})

describe('readPastedImage', () => {
  it('returns the image of a clipboard paste', () => {
    expect(readPastedImage({ files: [png], items: [] })).toBe(png)
  })

  it('reads an image item when `files` is empty', () => {
    const items = [
      { kind: 'string', type: 'text/plain', getAsFile: () => null },
      { kind: 'file', type: 'image/png', getAsFile: () => png },
    ]
    expect(readPastedImage({ files: [], items })).toBe(png)
  })

  it('ignores text and non-image files so link pasting still works', () => {
    expect(readPastedImage({ files: [txt], items: [] })).toBeNull()
    expect(readPastedImage(null)).toBeNull()
  })
})

describe('searchAndNavigate', () => {
  const href = (id: string) => `/search/anime/img-${id}`

  it('submits the file and navigates to the image search href', async () => {
    const submit = vi
      .fn()
      .mockResolvedValue({ result: confidentFixture, id: 'abc' })
    const navigate = vi.fn().mockResolvedValue(undefined)
    const outcome = await searchAndNavigate(
      { file: png, url: '' },
      { submit, navigate, href }
    )
    expect(submit).toHaveBeenCalledWith({ file: png, url: '' })
    expect(navigate).toHaveBeenCalledWith('/search/anime/img-abc')
    expect(outcome).toEqual({ ok: true })
  })

  it('submits a pasted link', async () => {
    const submit = vi
      .fn()
      .mockResolvedValue({ result: confidentFixture, id: 'x' })
    await searchAndNavigate(
      { file: null, url: ' https://e.com/a.jpg ' },
      { submit, navigate: vi.fn(), href }
    )
    expect(submit).toHaveBeenCalledWith({
      file: null,
      url: 'https://e.com/a.jpg',
    })
  })

  it('returns the request error and does not navigate', async () => {
    const navigate = vi.fn()
    const outcome = await searchAndNavigate(
      { file: png, url: '' },
      { submit: vi.fn().mockResolvedValue({ error: 'boom' }), navigate, href }
    )
    expect(outcome).toEqual({ error: 'boom' })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('errors when the response carries no id', async () => {
    const outcome = await searchAndNavigate(
      { file: png, url: '' },
      {
        submit: vi.fn().mockResolvedValue({ result: confidentFixture }),
        navigate: vi.fn(),
        href,
      }
    )
    expect(outcome).toEqual({ error: NO_RESULT_PAGE_MESSAGE })
  })

  it('does not submit without a file or link', async () => {
    const submit = vi.fn()
    const outcome = await searchAndNavigate(
      { file: null, url: '  ' },
      { submit, navigate: vi.fn(), href }
    )
    expect(submit).not.toHaveBeenCalled()
    expect(outcome).toEqual({ error: EMPTY_INPUT_MESSAGE })
  })
})
