/**
 * Drift test: every inline executable script a built page ships is covered by
 * the report-only `script-src`.
 *
 * @module config/__tests__/csp-built-output
 * @remarks
 * Runs against the real build, so it catches scripts the source-level hash
 * test cannot see (Astro runtime scripts, inlined chunks). Run
 * `bun run build` first; the test is skipped when `dist/` is absent. It boots
 * `dist/server/entry.mjs` on a free port with dummy env vars (pages used here
 * need no database or Redis) and stops it afterwards.
 */
import { type ChildProcess, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ENTRY = 'dist/server/entry.mjs'
const PAGES = ['/faq', '/login', '/showcase']
const built = existsSync(ENTRY)

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number }
      probe.close(() => resolve(port))
    })
  })

/** Bodies of inline executable scripts (JSON data and JSON-LD excluded). */
const inlineScripts = (html: string) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs ?? ''))
    .filter(([, attrs]) => !/type\s*=\s*["'][^"']*json/i.test(attrs ?? ''))
    .map(([, , body]) => body ?? '')

describe.skipIf(!built)('built pages vs report-only script-src', () => {
  let server: ChildProcess
  let base = ''

  beforeAll(async () => {
    const port = await freePort()
    base = `http://127.0.0.1:${port}`
    server = spawn('bun', [ENTRY], {
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: String(port),
        DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/x',
        REDIS_URL: 'redis://127.0.0.1:6379',
        APP_BASE_URL: base,
        BETTER_AUTH_SECRET: 'x'.repeat(32),
      },
      stdio: 'ignore',
    })
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        await fetch(`${base}/faq`)
        return
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    throw new Error('built server did not start')
  }, 30_000)

  afterAll(() => {
    server?.kill()
  })

  it.each(PAGES)(
    '%s: every inline script hash is in the policy',
    async (path) => {
      const response = await fetch(`${base}${path}`)
      const policy = response.headers.get('content-security-policy-report-only')
      expect(policy).toBeTruthy()
      const scripts = inlineScripts(await response.text())
      expect(scripts.length).toBeGreaterThan(0)
      for (const body of scripts) {
        const hash = `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`
        expect(
          policy,
          `${path}: uncovered inline script ${hash} (${body.slice(0, 60)}…)`
        ).toContain(hash)
      }
    }
  )
})
