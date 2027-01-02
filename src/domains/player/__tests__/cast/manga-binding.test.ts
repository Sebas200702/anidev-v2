/**
 * Manga cast binding: page images into a Google session (S6).
 *
 * @module domains/player/__tests__/cast/manga-binding
 */
import { createCastController } from '@player/cast/controller'
import { bindMangaCast } from '@player/cast/engine'
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import { fixtureMangaItem } from '@player/__tests__/helpers/manga-fixtures'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl } from './helpers'

const setup = async () => {
  const fake = fakeControl()
  const { backend, state } = fakeBackend('google', async () => fake.control)
  const controller = createCastController({
    backends: [backend],
    getKind: () => 'manga',
  })
  const engine = new MangaReaderEngine({
    source: new FixtureMangaSource(),
    preloadImage: () => () => {},
  })
  const unbind = bindMangaCast(engine, controller, () => 'https://anidev.app')
  await engine.load(fixtureMangaItem('Chapter 1', 'en-1', 'en'), {
    signal: new AbortController().signal,
  })
  state.hooks?.onAvailability('unknown')
  return { controller, engine, unbind, fake, backend }
}

describe('bindMangaCast', () => {
  it('does nothing on page turns without a session', async () => {
    const { engine, fake } = await setup()
    engine.seek(2)
    expect(fake.control.load).not.toHaveBeenCalled()
  })

  it('loads the new page image into the running session', async () => {
    const { controller, engine, fake } = await setup()
    await controller.toggle()
    engine.seek(1)
    const page = engine.getPages()[1]
    expect(fake.control.load).toHaveBeenCalledTimes(1)
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        contentUrl: new URL(page?.url ?? '', 'https://anidev.app').href,
        contentType: expect.stringMatching(/^image\//),
        startAt: 0,
      })
    )
    engine.seek(1)
    expect(fake.control.load).toHaveBeenCalledTimes(1)
  })

  it('sends the page again when the chapter is opened anew', async () => {
    const { controller, engine, fake } = await setup()
    await controller.toggle()

    await engine.load(fixtureMangaItem('Chapter 1', 'en-1', 'en'), {
      signal: new AbortController().signal,
    })

    expect(fake.control.load).toHaveBeenCalledTimes(1)
  })

  it('retries a page whose load failed', async () => {
    const { controller, engine, fake } = await setup()
    await controller.toggle()
    vi.mocked(fake.control.load).mockRejectedValueOnce(new Error('boom'))
    engine.seek(1)
    await vi.waitFor(() => expect(fake.control.load).toHaveBeenCalledTimes(1))
    await Promise.resolve()
    await Promise.resolve()
    engine.seek(1)
    expect(fake.control.load).toHaveBeenCalledTimes(2)
  })

  it('shows the first page of a chapter opened during the session', async () => {
    const { controller, engine, fake } = await setup()
    await controller.toggle()
    await engine.load(fixtureMangaItem('Chapter 2', 'en-2', 'en'), {
      signal: new AbortController().signal,
    })
    expect(fake.control.load).toHaveBeenCalledTimes(1)
  })

  it('ignores receiver time, status and ended changes', async () => {
    const { controller, engine, fake } = await setup()
    await controller.toggle()
    const before = engine.getSnapshot()
    fake.emit('time')
    fake.emit('status')
    fake.emit('ended')
    expect(engine.getSnapshot()).toEqual(before)
    expect(fake.control.load).not.toHaveBeenCalled()
  })

  it('unbinds without stopping the session on cleanup', async () => {
    const { controller, engine, unbind, fake } = await setup()
    await controller.toggle()
    unbind()
    expect(fake.control.end).not.toHaveBeenCalled()
    expect(controller.control).toBeDefined()
    engine.seek(1)
    expect(fake.control.load).not.toHaveBeenCalled()
  })

  it('leaves a source bound by a newer engine alone', async () => {
    const { controller, unbind } = await setup()
    const newer = vi.fn()
    controller.bind('manga', newer)
    unbind()
    expect(controller.unbind('manga', newer)).toBe(true)
  })
})
