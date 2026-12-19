/**
 * Unit tests for the private/reserved IP classifier (SSRF guard).
 *
 * @module shared/utils/__tests__/ip-range
 */
import { describe, expect, it } from 'vitest'
import { isPrivateAddress } from '@utils/ip-range'

const PRIVATE_IPV4 = [
  '0.0.0.0',
  '10.1.2.3',
  '100.64.0.1',
  '100.127.255.254',
  '127.0.0.1',
  '169.254.169.254',
  '172.16.0.1',
  '172.31.255.255',
  '192.168.1.1',
  '198.18.0.1',
  '198.19.255.255',
  '192.0.0.8',
  '192.0.2.10',
  '198.51.100.7',
  '203.0.113.9',
  '224.0.0.1',
  '255.255.255.255',
]
const PUBLIC_IPV4 = [
  '1.1.1.1',
  '8.8.8.8',
  '172.15.0.1',
  '172.32.0.1',
  '198.17.0.1',
  '198.20.0.1',
  '192.0.1.1',
  '100.63.0.1',
  '100.128.0.1',
]
const PRIVATE_IPV6 = [
  '::',
  '::1',
  'fe80::1',
  'fc00::1',
  'fd12:3456::1',
  'fec0::1',
  'ff02::1',
  '::ffff:127.0.0.1',
  '::ffff:7f00:1',
  '::ffff:10.0.0.1',
  '::ffff:0:10.0.0.1',
  '::ffff:0:a00:1',
  '64:ff9b::a00:1',
  '64:ff9b:1::1',
  '2001::1',
  '2001:db8::1',
  '2002:7f00:1::1',
  '2002:a00:1::1',
]
const PUBLIC_IPV6 = [
  '2606:4700:4700::1111',
  '2a09:bac5:26d1:aa::11:1fb',
  '::ffff:8.8.8.8',
  '2002:808:808::1',
]
const UNPARSEABLE = ['not-an-ip', '1.2.3']

const verdicts = (ips: string[], expected: boolean) =>
  ips.map((ip) => [ip, expected] as const)

describe('isPrivateAddress', () => {
  it.each([
    ...verdicts(PRIVATE_IPV4, true),
    ...verdicts(PUBLIC_IPV4, false),
    ...verdicts(PRIVATE_IPV6, true),
    ...verdicts(PUBLIC_IPV6, false),
    ...verdicts(UNPARSEABLE, true),
  ])('classifies %s as private=%s', (ip, expected) => {
    expect(isPrivateAddress(ip)).toBe(expected)
  })
})
