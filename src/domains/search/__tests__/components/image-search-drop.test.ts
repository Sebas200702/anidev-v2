/**
 * Drag and drop of the image-search dropzone (S26).
 *
 * @module domains/search/__tests__/components/image-search-drop
 */
import {
  createDropHandlers,
  pickDroppedImage,
} from '@search/components/search-bar/image-search/use-image-drop'
import { describe, expect, it, vi } from 'vitest'

const file = (name: string, type: string) => new File(['x'], name, { type })

const event = (files: File[], types: string[] = ['Files']) => ({
  preventDefault: vi.fn(),
  dataTransfer: { files, types, dropEffect: 'none' },
})

const setup = () => {
  const setDragging = vi.fn()
  const onFile = vi.fn()
  const onReject = vi.fn()
  const handlers = createDropHandlers({ setDragging, onFile, onReject })
  return { setDragging, onFile, onReject, handlers }
}

describe('pickDroppedImage', () => {
  it('accepts an image file', () => {
    const png = file('a.png', 'image/png')
    expect(pickDroppedImage([png])).toEqual({ file: png })
  })

  it('rejects a non-image file with a message', () => {
    const result = pickDroppedImage([file('a.txt', 'text/plain')])
    expect(result).toHaveProperty('error')
  })

  it('rejects an empty drop', () => {
    expect(pickDroppedImage([])).toHaveProperty('error')
  })
})

describe('createDropHandlers', () => {
  it('shows the drop target on drag enter and hides it on leave', () => {
    const { handlers, setDragging } = setup()
    handlers.onDragEnter(event([]))
    expect(setDragging).toHaveBeenLastCalledWith(true)
    handlers.onDragLeave(event([]))
    expect(setDragging).toHaveBeenLastCalledWith(false)
  })

  it('ignores drags that carry no files', () => {
    const { handlers, setDragging } = setup()
    handlers.onDragEnter(event([], ['text/plain']))
    expect(setDragging).not.toHaveBeenCalled()
  })

  it('hands a dropped image to onFile and clears the state', () => {
    const { handlers, setDragging, onFile, onReject } = setup()
    const png = file('a.png', 'image/png')
    const drop = event([png])
    handlers.onDrop(drop)
    expect(drop.preventDefault).toHaveBeenCalled()
    expect(onFile).toHaveBeenCalledWith(png)
    expect(onReject).not.toHaveBeenCalled()
    expect(setDragging).toHaveBeenLastCalledWith(false)
  })

  it('rejects a dropped non-image without starting a search', () => {
    const { handlers, onFile, onReject } = setup()
    handlers.onDrop(event([file('a.pdf', 'application/pdf')]))
    expect(onFile).not.toHaveBeenCalled()
    expect(onReject).toHaveBeenCalledWith(expect.any(String))
  })
})
