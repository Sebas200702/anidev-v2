/**
 * Tests for the env-driven Content Security Policy builder.
 *
 * @module middleware/__tests__/security-headers-policy
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { S3_PUBLIC_URL: 'http://localhost:9000/anidev-media' },
}))

import {
  buildContentSecurityPolicy,
  CONTENT_SECURITY_POLICY,
  META_CONTENT_SECURITY_POLICY,
} from '@middleware/security-headers'
import { receiverPolicy } from '@config/security-headers'

const imgSrc = (policy: string) =>
  policy.split('; ').find((directive) => directive.startsWith('img-src'))

const connectSrc = (policy: string) =>
  policy.split('; ').find((directive) => directive.startsWith('connect-src'))

describe('static policy hardening', () => {
  it('drops legacy script hosts and the hardcoded Sentry host, adds base-uri', () => {
    const policy = buildContentSecurityPolicy()
    expect(policy).not.toContain('cdn.jsdelivr.net')
    expect(policy).not.toContain('http://www.gstatic.com')
    expect(policy).not.toContain('sentry.io')
    expect(policy).toContain("base-uri 'self'")
  })
})

describe('self-hosted fonts', () => {
  it('serves fonts only from the app origin', () => {
    const fontSrc = buildContentSecurityPolicy()
      .split('; ')
      .find((directive) => directive.startsWith('font-src'))
    expect(fontSrc).toBe("font-src 'self'")
  })
})

describe('Cloudflare Web Analytics', () => {
  it('allows only the beacon script and its reporting endpoint', () => {
    const policy = buildContentSecurityPolicy()
    const scriptSrc = policy
      .split('; ')
      .find((directive) => directive.startsWith('script-src'))
    expect(scriptSrc).toContain('https://static.cloudflareinsights.com')
    expect(connectSrc(policy)).toContain('https://cloudflareinsights.com')
    expect(scriptSrc).not.toContain('https://*')
    expect(scriptSrc).not.toContain(' https: ')
  })
})

describe('Sentry origin in connect-src', () => {
  it('derives the origin from the DSNs, deduplicated', () => {
    const directive = connectSrc(
      buildContentSecurityPolicy(undefined, [
        'https://key@rustrak.example.com/1',
        'https://other@rustrak.example.com/2',
        undefined,
      ])
    )
    expect(directive?.match(/rustrak\.example\.com/g)).toHaveLength(1)
    expect(directive).toContain('https://rustrak.example.com')
    expect(directive).not.toContain('key@')
  })

  it('ignores unset or invalid DSNs', () => {
    expect(connectSrc(buildContentSecurityPolicy(undefined, ['nope']))).toBe(
      connectSrc(buildContentSecurityPolicy())
    )
  })
})

describe('buildContentSecurityPolicy', () => {
  it('keeps the static img-src when storage is not configured', () => {
    const directive = imgSrc(buildContentSecurityPolicy())
    expect(directive).toContain("'self'")
    expect(directive).not.toContain('localhost:9000')
  })

  it('adds only the storage origin to img-src', () => {
    const directive = imgSrc(
      buildContentSecurityPolicy('https://media.example.com/bucket/')
    )
    expect(directive).toMatch(/ https:\/\/media\.example\.com$/)
  })

  it('derives the header and meta policies from env', () => {
    expect(imgSrc(CONTENT_SECURITY_POLICY)).toContain('http://localhost:9000')
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'")
    expect(META_CONTENT_SECURITY_POLICY).not.toContain('frame-ancestors')
    expect(imgSrc(META_CONTENT_SECURITY_POLICY)).toContain(
      'http://localhost:9000'
    )
  })
})

describe('cast receiver policy', () => {
  it('adds only what the Cast receiver SDK needs', () => {
    const base = "script-src 'self'; connect-src 'self'; img-src 'self'"

    expect(receiverPolicy(base)).toBe(
      "script-src 'self' https://ajax.googleapis.com; connect-src 'self' ws://localhost:8008; img-src 'self'"
    )
  })
})
