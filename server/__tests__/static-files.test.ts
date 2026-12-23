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
  // Vitest runs on Node: a Blob stands in for `Bun.file`.
  vi.stubGlobal('Bun', {
    file: (path: string) =>
      new Blob([readFileSync(path)], { type: 'text/javascript;charset=utf-8' }),
  })
  root = mkdtempSync(join(tmpdir(), 'static-files-'))
  mkdirSync(join(root, '_astro'))
  mkdirSync(join(root, 'dir'))
  mkdirSync(join(root, '.well-known'))
  writeFileSync(join(root, '_astro', 'app.abc.js'), '0123456789')
  writeFileSync(join(root, 'favicon.svg'), '<svg/>')
  writeFileSync(join(root, '.secret'), 'x')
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

  it('serves public files revalidated on every request', async () => {
    const res = await serve()(get('/favicon.svg'))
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
})
