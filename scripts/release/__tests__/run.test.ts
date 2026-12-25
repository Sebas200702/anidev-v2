import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { run } from '@scripts/release/discord/run'
import { TOKEN, WEBHOOK, release } from './support/fixtures'

const dir = mkdtempSync(join(tmpdir(), 'discord-release-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const file = (name: string, data: unknown) => {
  const path = join(dir, name)
  writeFileSync(path, JSON.stringify(data))
  return path
}

const setup = () => {
  const lines: string[] = []
  const deps = {
    fetch: vi.fn(async () => new Response(null, { status: 204 })),
    sleep: async () => {},
    log: (line: string) => lines.push(line),
    render: async () => Buffer.from('png'),
  }
  return { deps, lines }
}
const env = { DISCORD_RELEASE_WEBHOOK_URL: WEBHOOK }

describe('run', () => {
  it('sends an announceable release', async () => {
    const { deps, lines } = setup()
    const args = ['--release', file('ok.json', release())]
    expect(await run(args, env, deps)).toBe(0)
    expect(deps.fetch).toHaveBeenCalledTimes(1)
    expect(lines.join()).not.toContain(TOKEN)
  })

  it('skips a release without features or breaking changes', async () => {
    const { deps, lines } = setup()
    const body = '### Bug Fixes\n\n* a'
    const args = ['--release', file('fix.json', release({ body }))]
    expect(await run(args, env, deps)).toBe(0)
    expect(deps.fetch).not.toHaveBeenCalled()
    expect(lines.join()).toContain('not announced')
  })

  it('exits 0 without the secret', async () => {
    const { deps, lines } = setup()
    const args = ['--release', file('ok.json', release())]
    expect(await run(args, {}, deps)).toBe(0)
    expect(deps.fetch).not.toHaveBeenCalled()
    expect(lines.join()).toContain('DISCORD_RELEASE_WEBHOOK_URL is not set')
  })

  it('exits 1 on an invalid URL without printing it', async () => {
    const { deps, lines } = setup()
    const args = ['--release', file('ok.json', release())]
    const bad = { DISCORD_RELEASE_WEBHOOK_URL: `https://evil.com/${TOKEN}` }
    expect(await run(args, bad, deps)).toBe(1)
    expect(lines.join()).not.toContain(TOKEN)
  })

  it('exits 1 when the send fails or the input is broken', async () => {
    const { deps } = setup()
    deps.fetch.mockResolvedValue(new Response('nope', { status: 403 }))
    const args = ['--release', file('ok.json', release())]
    expect(await run(args, env, deps)).toBe(1)
    expect(await run([], env, deps)).toBe(1)
    expect(await run(['--release', file('bad.json', {})], env, deps)).toBe(1)
  })

  it('writes banner and payload on a dry run, needing no secret', async () => {
    const { deps } = setup()
    const out = join(dir, 'out')
    const args = ['--release', file('ok.json', release()), '--dry-run', '--out']
    expect(await run([...args, out], {}, deps)).toBe(0)
    expect(deps.fetch).not.toHaveBeenCalled()
    expect(readFileSync(join(out, 'anidev-v0.76.0.png'), 'utf8')).toBe('png')
    const payload = JSON.parse(
      readFileSync(join(out, 'anidev-v0.76.0.json'), 'utf8')
    )
    expect(payload.embeds[0].title).toBe('AniDev v0.76.0')
  })
})
