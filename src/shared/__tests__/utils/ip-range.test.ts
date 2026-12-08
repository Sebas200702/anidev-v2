import { describe, expect, it } from 'vitest'
import { isPrivateAddress } from '@utils/ip-range'

describe('isPrivateAddress', () => {
  it.each([
    '0.0.0.0',
    '10.1.2.3',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '100.64.0.1',
    '100.127.255.255',
    '224.0.0.1',
    '255.255.255.255',
  ])('blocks the reserved IPv4 %s', (ip) => {
    expect(isPrivateAddress(ip)).toBe(true)
  })

  it.each(['8.8.8.8', '1.1.1.1', '172.15.0.1', '172.32.0.1', '100.63.0.1'])(
    'allows the public IPv4 %s',
    (ip) => {
      expect(isPrivateAddress(ip)).toBe(false)
    }
  )

  it.each([
    '::',
    '::1',
    '0:0:0:0:0:0:0:1',
    'fe80::1',
    'febf::1',
    'fc00::1',
    'fd12:3456::1',
    'ff02::1',
    '64:ff9b::808:808',
  ])('blocks the reserved IPv6 %s', (ip) => {
    expect(isPrivateAddress(ip)).toBe(true)
  })

  it.each(['2606:4700:4700::1111', '2001:4860:4860::8888'])(
    'allows the public IPv6 %s',
    (ip) => {
      expect(isPrivateAddress(ip)).toBe(false)
    }
  )

  it('judges IPv4-mapped addresses by the embedded IPv4', () => {
    expect(isPrivateAddress('::ffff:127.0.0.1')).toBe(true)
    expect(isPrivateAddress('::ffff:7f00:1')).toBe(true)
    expect(isPrivateAddress('::ffff:10.0.0.1')).toBe(true)
    expect(isPrivateAddress('::ffff:8.8.8.8')).toBe(false)
    expect(isPrivateAddress('::ffff:808:808')).toBe(false)
  })

  it('judges 6to4 addresses by the embedded IPv4', () => {
    expect(isPrivateAddress('2002:7f00:1::')).toBe(true)
    expect(isPrivateAddress('2002:808:808::')).toBe(false)
  })

  it('accepts expanded and uppercase IPv6 forms', () => {
    expect(isPrivateAddress('FE80:0000:0000:0000:0000:0000:0000:0001')).toBe(
      true
    )
    expect(isPrivateAddress('2606:4700:4700:0:0:0:0:1111')).toBe(false)
  })

  it.each(['', 'localhost', 'example.com', '1.2.3', '1.2.3.4.5', '::g', ':::'])(
    'treats the non-IP literal %j as unsafe',
    (value) => {
      expect(isPrivateAddress(value)).toBe(true)
    }
  )
})
