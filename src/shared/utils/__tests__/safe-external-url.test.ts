/**
 * Tests for {@link assertSafeExternalUrl}.
 *
 * @module shared/utils/__tests__/safe-external-url
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'
import {
  assertSafeExternalUrl,
  assertSafeExternalUrlResolved,
} from '@shared/utils/safe-external-url'

const lookupMock = vi.hoisted(() => vi.fn())
vi.mock('node:dns/promises', () => ({ lookup: lookupMock }))

describe('assertSafeExternalUrl', () => {
  it('accepts a public https URL', () => {
    expect(() =>
      assertSafeExternalUrl('https://cdn.myanimelist.net/image.jpg')
    ).not.toThrow()
  })

  it.each([
    'http://cdn.example/image.jpg',
    'ftp://cdn.example/image.jpg',
    'javascript:alert(1)',
    'data:text/html,<h1>hi</h1>',
    'https://user:pass@cdn.example/image.jpg',
    'https://localhost/image.jpg',
    'https://foo.localhost/image.jpg',
    'https://metadata.google.internal/image.jpg',
    'https://127.0.0.1/image.jpg',
    'https://10.0.0.5/image.jpg',
    'https://172.16.0.5/image.jpg',
    'https://192.168.1.5/image.jpg',
    'https://169.254.169.254/image.jpg',
    'https://[::1]/image.jpg',
    'https://[fe80::1]/image.jpg',
    'https://[febf::1]/image.jpg',
    'https://[::ffff:127.0.0.1]/image.jpg',
    'https://[::ffff:7f00:1]/image.jpg',
    'https://[::ffff:169.254.169.254]/image.jpg',
    'https://[::ffff:a9fe:a9fe]/image.jpg',
    'https://[64:ff9b::7f00:1]/image.jpg',
    'https://[0:0:0:0:0:0:0:1]/image.jpg',
    'https://[0000:0000:0000:0000:0000:0000:0000:0001]/image.jpg',
    'not-a-url',
  ])('rejects %s as DomainError', (url) => {
    expect(() => assertSafeExternalUrl(url)).toThrow(DomainError)
  })
})

describe('assertSafeExternalUrlResolved', () => {
  beforeEach(() => {
    lookupMock.mockReset()
  })

  it('accepts hosts resolving only to public addresses', async () => {
    lookupMock.mockResolvedValue([{ address: '93.184.216.34', family: 4 }])
    await expect(
      assertSafeExternalUrlResolved('https://cdn.example/x.jpg')
    ).resolves.toBeUndefined()
  })

  it('rejects hosts where any resolved address is private', async () => {
    lookupMock.mockResolvedValue([
      { address: '93.184.216.34', family: 4 },
      { address: '10.0.0.1', family: 4 },
    ])
    await expect(
      assertSafeExternalUrlResolved('https://rebind.example/x.jpg')
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('rejects hosts resolving to IPv4-mapped loopback', async () => {
    lookupMock.mockResolvedValue([{ address: '::ffff:7f00:1', family: 6 }])
    await expect(
      assertSafeExternalUrlResolved('https://rebind.example/x.jpg')
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('rejects when DNS resolution fails', async () => {
    lookupMock.mockImplementation(async () => {
      throw new Error('ENOTFOUND')
    })
    await expect(
      assertSafeExternalUrlResolved('https://nx.example/x.jpg')
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('does not resolve literal IPs and still rejects unsafe ones', async () => {
    await expect(
      assertSafeExternalUrlResolved('https://127.0.0.1/x')
    ).rejects.toBeInstanceOf(DomainError)
    expect(lookupMock).not.toHaveBeenCalled()
  })
})
