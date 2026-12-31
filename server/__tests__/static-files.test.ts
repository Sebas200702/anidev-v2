/**
 * @module server/__tests__/static-files
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createStaticHandler } from '../static-files'

let root: string
const get = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, init)

beforeAll(() => {
  // Under Node there is no `Bun.file`: a Blob stands in. Bun's global is real
  // and cannot be redefined.
  if (!('Bun' in globalThis))
    vi.stubGlobal('Bun', {
      file: (path: string) =>
        new Blob([readFileSync(path)], {
          type: 'text/javascript;charset=utf-8',
        }),
    })
  root = mkdtempSync(join(tmpdir(), 'static-files-'))
  mkdirSync(join(root, '_astro'))
  mkdirSync(join(root, 'dir'))
  mkdirSync(join(root, '.well-known'))
  writeFileSync(join(root, '_astro', 'app.abc.js'), '0123456789')
  writeFileSync(join(root, 'favicon.svg'), '<svg/>')
  writeFileSync(join(root, '.secret'), 'x')
  writeFileSync(join(root, '_astro', 'big.abc.js'), 'plain-bytes')
  writeFileSync(join(root, '_astro', 'big.abc.js.br'), 'br-bytes')
  writeFileSync(join(root, '_astro', 'big.abc.js.gz'), 'gz-bytes')
  for (const dir of ['magazines', 'placeholders']) mkdirSync(join(root, dir))
  for (const file of [
    'favicon.ico',
    'favicon.png',
    'placeholder.webp',
    'magazines/a.png',
    'placeholders/a.svg',
    'og-image.png',
  ])
    writeFileSync(join(root, file), 'x')
  writeFileSync(join(root, '.well-known', 'x.txt'), 'wk')
})

afterAll(() => {
  vi.unstubAllGlobals()
  rmSync(root, { recursive: true, force: true })
})

describe('createStaticHandler', () => {
  const serve = () => createStaticHandler(root)

  it('serves hashed assets as immutable for a year', async () => {
    const res = await serve()(get('/_astro/app.abc.js'))
    expect(res?.status).toBe(200)
    expect(res?.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable'
    )
    expect(res?.headers.get('content-type')).toBe(
      'text/javascript; charset=utf-8'
    )
    expect(res?.headers.get('etag')).toMatch(/^W\/"/)
    expect(res?.headers.get('last-modified')).toBeTruthy()
    expect(await res?.text()).toBe('0123456789')
  })

  it('keeps logos, placeholders and favicons for a day', async () => {
    for (const path of [
      '/favicon.svg',
      '/favicon.ico',
      '/favicon.png',
      '/placeholder.webp',
      '/magazines/a.png',
      '/placeholders/a.svg',
    ]) {
      const res = await serve()(get(path))
      expect(res?.headers.get('cache-control'), path).toBe(
        'public, max-age=86400, stale-while-revalidate=604800'
      )
    }
  })

  it('serves other public files revalidated on every request', async () => {
    const res = await serve()(get('/og-image.png'))
    expect(res?.headers.get('cache-control')).toBe('public, max-age=0')
  })

  it('answers 304 when the ETag still matches', async () => {
    const first = await serve()(get('/favicon.svg'))
    const res = await serve()(
      get('/favicon.svg', {
        headers: { 'if-none-match': first?.headers.get('etag') ?? '' },
      })
    )
    expect(res?.status).toBe(304)
    expect(await res?.text()).toBe('')
  })

  it('answers a byte range with 206 and rejects an unsatisfiable one', async () => {
    const ok = await serve()(
      get('/_astro/app.abc.js', { headers: { range: 'bytes=2-4' } })
    )
    expect(ok?.status).toBe(206)
    expect(ok?.headers.get('content-range')).toBe('bytes 2-4/10')
    expect(await ok?.text()).toBe('234')
    const suffix = await serve()(
      get('/_astro/app.abc.js', { headers: { range: 'bytes=-3' } })
    )
    expect(await suffix?.text()).toBe('789')
    const bad = await serve()(
      get('/_astro/app.abc.js', { headers: { range: 'bytes=50-60' } })
    )
    expect(bad?.status).toBe(416)
    expect(bad?.headers.get('content-range')).toBe('bytes */10')
  })

  it('falls through for what is not a servable file', async () => {
    const handler = serve()
    for (const path of [
      '/missing.js',
      '/dir',
      '/.secret',
      '/_astro/..%2f..%2fetc/passwd',
      '/%E0%A4%A',
    ]) {
      expect(await handler(get(path)), path).toBeUndefined()
    }
    expect(
      await handler(get('/favicon.svg', { method: 'POST' }))
    ).toBeUndefined()
  })

  it('allows /.well-known/', async () => {
    const res = await serve()(get('/.well-known/x.txt'))
    expect(await res?.text()).toBe('wk')
  })

  describe('precompressed files', () => {
    const PATH = '/_astro/big.abc.js'
    const encoded = (encoding: string, init: Record<string, string> = {}) =>
      serve()(get(PATH, { headers: { 'accept-encoding': encoding, ...init } }))

    it.each([
      ['gzip, br', 'br', 'br-bytes'],
      ['gzip', 'gzip', 'gz-bytes'],
      ['br;q=0, gzip', 'gzip', 'gz-bytes'],
    ])('answers %s with %s', async (header, encoding, body) => {
      const res = await encoded(header)
      expect(res?.headers.get('content-encoding')).toBe(encoding)
      expect(res?.headers.get('vary')).toBe('Accept-Encoding')
      expect(res?.headers.get('content-type')).toBe(
        'text/javascript; charset=utf-8'
      )
      expect(res?.headers.get('accept-ranges')).toBeNull()
      expect(res?.headers.get('cache-control')).toContain('immutable')
      expect(await res?.text()).toBe(body)
    })

    it('answers the plain file, still varying, without an encoding', async () => {
      const res = await serve()(get(PATH))
      expect(res?.headers.get('content-encoding')).toBeNull()
      expect(res?.headers.get('vary')).toBe('Accept-Encoding')
      expect(await res?.text()).toBe('plain-bytes')
    })

    it('gives each encoding its own ETag and answers 304 to it', async () => {
      const plain = (await serve()(get(PATH)))?.headers.get('etag')
      const br = (await encoded('br'))?.headers.get('etag') ?? ''
      const gzip = (await encoded('gzip'))?.headers.get('etag')
      expect(new Set([plain, br, gzip]).size).toBe(3)
      const res = await encoded('br', { 'if-none-match': br })
      expect(res?.status).toBe(304)
      expect(res?.headers.get('vary')).toBe('Accept-Encoding')
      const other = await encoded('gzip', { 'if-none-match': br })
      expect(other?.status).toBe(200)
    })

    it('serves a range from the plain file only', async () => {
      const res = await encoded('br', { range: 'bytes=0-4' })
      expect(res?.status).toBe(206)
      expect(res?.headers.get('content-encoding')).toBeNull()
      expect(await res?.text()).toBe('plain')
    })

    it('answers HEAD with the encoded headers', async () => {
      const res = await serve()(
        get(PATH, { method: 'HEAD', headers: { 'accept-encoding': 'br' } })
      )
      expect(res?.headers.get('content-encoding')).toBe('br')
    })
  })
})
