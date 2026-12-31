import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildUpstreamUrl,
  parseBase,
  parseProxyOrigin,
  resolveInsideRoots,
  sanitizeName,
} from '../validate'

const roots = ['/repo', '/tmp/t']

describe('resolveInsideRoots', () => {
  it('accepts paths inside an allowed root', () => {
    expect(resolveInsideRoots('/repo/out', roots)).toBe(resolve('/repo/out'))
    expect(resolveInsideRoots('/tmp/t/a/b', roots)).toBe(resolve('/tmp/t/a/b'))
  })
  it('accepts the root itself', () => {
    expect(resolveInsideRoots('/repo', roots)).toBe(resolve('/repo'))
  })
  it('rejects paths outside the roots', () => {
    expect(() => resolveInsideRoots('/etc/x', roots)).toThrow(/outside/)
  })
  it('rejects traversal and sibling-prefix paths', () => {
    expect(() => resolveInsideRoots('/repo/../etc', roots)).toThrow()
    expect(() => resolveInsideRoots('/repo-evil/x', roots)).toThrow()
  })
  it('resolves relative paths against the first root cwd default', () => {
    const p = resolveInsideRoots(join(tmpdir(), 'x'), [tmpdir()])
    expect(p).toBe(join(tmpdir(), 'x'))
  })
})

describe('sanitizeName', () => {
  it('keeps only [a-z0-9-]', () => {
    expect(sanitizeName('01-Home/../Évil name.json')).toMatch(/^[a-z0-9-]+$/)
  })
  it('never yields an empty name', () => {
    expect(sanitizeName('///')).toBe('page')
  })
})

describe('parseProxyOrigin', () => {
  it('accepts loopback http/https origins', () => {
    expect(parseProxyOrigin('http://127.0.0.1:4332')).toBe(
      'http://127.0.0.1:4332'
    )
    expect(parseProxyOrigin('http://localhost:1/')).toBe('http://localhost:1')
    expect(parseProxyOrigin('http://[::1]:80')).toBe('http://[::1]')
  })
  it('rejects remote hosts and other protocols', () => {
    expect(() => parseProxyOrigin('http://example.com')).toThrow(/loopback/)
    expect(() => parseProxyOrigin('file:///etc/passwd')).toThrow(/http/)
    expect(() => parseProxyOrigin('nonsense')).toThrow()
  })
})

describe('parseBase', () => {
  it('accepts the allowlisted remote and loopback', () => {
    expect(parseBase('https://anidev.app/')).toEqual({
      url: 'https://anidev.app',
      remote: true,
    })
    expect(parseBase('http://127.0.0.1:4340')).toEqual({
      url: 'http://127.0.0.1:4340',
      remote: false,
    })
  })
  it('rejects other hosts', () => {
    expect(() => parseBase('https://evil.com')).toThrow(/allowed/)
    expect(() => parseBase('ftp://127.0.0.1')).toThrow(/http/)
  })
})

describe('buildUpstreamUrl', () => {
  it('joins origin and path with query', () => {
    expect(buildUpstreamUrl('http://127.0.0.1:1', '/a/b?x=1')).toBe(
      'http://127.0.0.1:1/a/b?x=1'
    )
  })
  it('rejects absolute, protocol-relative and backslash targets', () => {
    for (const bad of ['http://evil.com/', '//evil.com/x', '/\\evil.com', 'x'])
      expect(() => buildUpstreamUrl('http://127.0.0.1:1', bad)).toThrow()
  })
})
