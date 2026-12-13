/**
 * Unit tests for the per-host referer/origin map and allow-list (SSRF guard).
 *
 * @module domains/streaming/__tests__/hosts/policy
 * @remarks
 * The map is the allow-list: a host without an entry is rejected with a typed
 * domain error BEFORE any network call. `miruro.tv` must never be sent to —
 * the live proxy rejects it with a 500 (scraper T5), and fetching the source
 * site itself is out of scope for the playback proxy.
 */
import { describe, expect, it } from 'vitest'
import { DomainError } from '@shared/errors/app-error'

const {
  getUpstreamHeaders,
  assertUpstreamHostAllowed,
  isUpstreamHostAllowed,
  mergeRowHeaders,
} = await import('../../hosts')

describe('getUpstreamHeaders (tuned defaults)', () => {
  it('maps the measured provider stream host to strm.cx referer and origin', () => {
    expect(getUpstreamHeaders('echomeadow.glowmoon.top')).toEqual({
      Referer: 'https://strm.cx/',
      Origin: 'https://strm.cx/',
    })
  })

  it('maps both keeply proxies to the strm.cx referer', () => {
    expect(getUpstreamHeaders('s1.keeply.top')).toEqual({
      Referer: 'https://strm.cx/',
    })
    expect(getUpstreamHeaders('s2.keeply.top')).toEqual({
      Referer: 'https://strm.cx/',
    })
  })

  it('accepts ultracloud.cc as an upstream host (referer accepted by the proxy)', () => {
    expect(getUpstreamHeaders('ultracloud.cc')).toEqual({
      Referer: 'https://strm.cx/',
    })
  })

  it('maps verified Miruro bee/hop CDN hosts (nexabloom, krussdomi)', () => {
    expect(getUpstreamHeaders('fetch1.nexabloom.top')).toEqual({
      Referer: 'https://megaplay.buzz/',
    })
    expect(getUpstreamHeaders('hls.krussdomi.com')).toEqual({
      Referer: 'https://krussdomi.com/',
    })
  })

  it('maps the rotated hop and bee CDN hosts seen in production', () => {
    expect(getUpstreamHeaders('bl1.advancedairesearchlab.xyz')).toEqual({
      Referer: 'https://krussdomi.com/',
      Origin: 'https://krussdomi.com',
    })
    expect(getUpstreamHeaders('st1.advancedairesearchlab.xyz')).toEqual({
      Referer: 'https://krussdomi.com/',
      Origin: 'https://krussdomi.com',
    })
    for (const host of [
      'media.anix.re',
      'media.hianimetv.ch',
      'media2.hianimetv.ch',
    ]) {
      expect(getUpstreamHeaders(host)).toEqual({
        Referer: 'https://megaplay.buzz/',
      })
    }
  })

  it('maps the subtitle CDN hosts with the referer each one requires', () => {
    for (const host of [
      'lime.frostheron.top',
      'frostwrenorbit.velvethollowmeadow.top',
      'sailsearaven.sailorbitglade.top',
      'lunar.brightlight40.top',
    ]) {
      expect(getUpstreamHeaders(host)).toEqual({
        Referer: 'https://strm.cx/',
        Origin: 'https://strm.cx',
      })
    }
    for (const host of ['mjmff.mysubsplay.com', 'ow13u.mysubsplay.com']) {
      expect(getUpstreamHeaders(host)).toEqual({
        Referer: 'https://megaplay.buzz/',
        Origin: 'https://megaplay.buzz',
      })
    }
    expect(getUpstreamHeaders('krussdomi.com')).toEqual({
      Referer: 'https://krussdomi.com/',
      Origin: 'https://krussdomi.com',
    })
  })

  it('has no tuned entry for lookalikes and bare roots of the CDN domains', () => {
    for (const host of [
      'advancedairesearchlab.xyz',
      'evilanix.re',
      'anix.re.evil.test',
      'hianimetv.ch',
      'frostheron.top',
      'evilmysubsplay.com',
    ]) {
      expect(getUpstreamHeaders(host)).toBeUndefined()
    }
  })

  it('matches rotating subdomains via suffix allow-list', () => {
    expect(getUpstreamHeaders('node42.glowmoon.top')).toEqual({
      Referer: 'https://strm.cx/',
      Origin: 'https://strm.cx/',
    })
    expect(getUpstreamHeaders('edge9.nexabloom.top')).toEqual({
      Referer: 'https://megaplay.buzz/',
    })
    expect(getUpstreamHeaders('cdn2.krussdomi.com')).toEqual({
      Referer: 'https://krussdomi.com/',
    })
    expect(getUpstreamHeaders('s9.keeply.top')).toEqual({
      Referer: 'https://strm.cx/',
    })
    expect(getUpstreamHeaders('nika.playmudos.com')).toEqual({
      Referer: 'https://jkanime.net/',
      Origin: 'https://jkanime.net',
    })
    expect(getUpstreamHeaders('subs5.strem.io')).toEqual({})
  })

  it('rejects miruro.tv — the source site is never fetched', () => {
    expect(getUpstreamHeaders('miruro.tv')).toBeUndefined()
  })

  it('rejects unknown hosts, lookalike domains, bare root suffixes, and internal addresses', () => {
    expect(getUpstreamHeaders('evil.example')).toBeUndefined()
    expect(getUpstreamHeaders('evilglowmoon.top')).toBeUndefined()
    expect(getUpstreamHeaders('evilnexabloom.top')).toBeUndefined()
    expect(getUpstreamHeaders('evilplaymudos.com')).toBeUndefined()
    expect(getUpstreamHeaders('playmudos.com')).toBeUndefined()
    expect(getUpstreamHeaders('evilstrem.io')).toBeUndefined()
    expect(getUpstreamHeaders('strem.io')).toBeUndefined()
    expect(getUpstreamHeaders('glowmoon.top')).toBeUndefined()
    expect(getUpstreamHeaders('.glowmoon.top')).toBeUndefined()
    expect(getUpstreamHeaders('bad..glowmoon.top')).toBeUndefined()
    expect(getUpstreamHeaders('169.254.169.254')).toBeUndefined()
    expect(getUpstreamHeaders('127.0.0.1')).toBeUndefined()
    expect(getUpstreamHeaders('[::1]')).toBeUndefined()
    expect(getUpstreamHeaders('localhost')).toBeUndefined()
  })

  it('matches hosts case-insensitively and ignores the port', () => {
    expect(getUpstreamHeaders('ECHOMEADOW.GLOWMOON.TOP')).toBeDefined()
    expect(getUpstreamHeaders('s1.keeply.top:443')).toBeDefined()
    expect(getUpstreamHeaders('CDN9.NEXABLOOM.TOP:8443')).toEqual({
      Referer: 'https://megaplay.buzz/',
    })
  })
})

describe('isUpstreamHostAllowed', () => {
  it('returns true for exact and suffix-matched CDN hosts', () => {
    expect(isUpstreamHostAllowed('echomeadow.glowmoon.top')).toBe(true)
    expect(isUpstreamHostAllowed('fetch1.nexabloom.top')).toBe(true)
    expect(isUpstreamHostAllowed('hls.krussdomi.com')).toBe(true)
    expect(isUpstreamHostAllowed('edge3.glowmoon.top')).toBe(true)
    expect(isUpstreamHostAllowed('nika.playmudos.com')).toBe(true)
    expect(isUpstreamHostAllowed('subs5.strem.io')).toBe(true)
  })

  it('accepts public hostnames never seen before, since CDNs rotate', () => {
    for (const host of [
      'cobaltocean48.newcdn.top',
      'media.anix.re',
      'evilglowmoon.top',
      'a.b.c.example.org',
      'xn--bcher-kva.example',
    ]) {
      expect(isUpstreamHostAllowed(host)).toBe(true)
    }
  })

  it('rejects IP literals, localhost, internal names and miruro.tv', () => {
    for (const host of [
      'miruro.tv',
      'localhost',
      '127.0.0.1',
      '10.0.0.5',
      '169.254.169.254',
      '[::1]',
      '::1',
      'intranet',
      'db.internal',
      'printer.local',
      'api.localhost',
      'router.lan',
      'dead.knob-cdn.invalid',
      'host.test',
      'abc.onion',
      'bad host.com',
      'under_score.example.com',
      `${'a'.repeat(250)}.com`,
      '',
    ]) {
      expect(isUpstreamHostAllowed(host)).toBe(false)
    }
  })

  it('judges a rooted (trailing dot) or mixed-case name like its plain form', () => {
    expect(isUpstreamHostAllowed('localhost.')).toBe(false)
    expect(isUpstreamHostAllowed('foo.localhost.')).toBe(false)
    expect(isUpstreamHostAllowed('MIRURO.TV.')).toBe(false)
    expect(isUpstreamHostAllowed('Cdn.Example.TOP.')).toBe(true)
  })

  it('strips the port before judging the host', () => {
    expect(isUpstreamHostAllowed('cdn.example.top:443')).toBe(true)
    expect(isUpstreamHostAllowed('localhost:3000')).toBe(false)
  })
})

describe('assertUpstreamHostAllowed', () => {
  it('returns an empty base for a public host without a tuned entry', () => {
    expect(assertUpstreamHostAllowed('cobaltocean48.newcdn.top')).toEqual({})
  })

  it('returns the mapped headers for an allowed host', () => {
    expect(assertUpstreamHostAllowed('echomeadow.glowmoon.top')).toEqual({
      Referer: 'https://strm.cx/',
      Origin: 'https://strm.cx/',
    })
  })

  it('throws a typed DomainError before any network call for unmapped hosts', () => {
    let thrown: unknown
    try {
      assertUpstreamHostAllowed('miruro.tv')
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBeInstanceOf(DomainError)
    expect((thrown as DomainError).code).toBe('STREAM_HOST_NOT_ALLOWED')
    expect((thrown as DomainError).details).toEqual({ host: 'miruro.tv' })
  })
})

describe('mergeRowHeaders (jsonb over defaults)', () => {
  const base = { Referer: 'https://strm.cx/', Origin: 'https://strm.cx/' }

  it('row headers override the per-host defaults', () => {
    expect(
      mergeRowHeaders(base, { Referer: 'https://ultracloud.cc/' })
    ).toEqual({
      Referer: 'https://ultracloud.cc/',
      Origin: 'https://strm.cx/',
    })
  })

  it('keeps the defaults untouched when the row has no headers', () => {
    expect(mergeRowHeaders(base, null)).toEqual(base)
    expect(mergeRowHeaders(base, undefined)).toEqual(base)
  })

  it('drops header names outside the safe set (no Cookie/Host injection)', () => {
    expect(
      mergeRowHeaders(base, {
        Cookie: 'session=stolen',
        Host: 'evil.example',
        Referer: 'https://ultracloud.cc/',
      })
    ).toEqual({ Referer: 'https://ultracloud.cc/', Origin: 'https://strm.cx/' })
  })

  it('drops non-string values and matches names case-insensitively', () => {
    expect(
      mergeRowHeaders(base, {
        referer: 'https://ultracloud.cc/',
        Origin: 42,
      })
    ).toEqual({ Referer: 'https://ultracloud.cc/', Origin: 'https://strm.cx/' })
  })
})

describe('Spanish stream sources (scraper embed hosts)', () => {
  const MP4UPLOAD = { Referer: 'https://www.mp4upload.com/' }
  const YOURUPLOAD = { Referer: 'https://www.yourupload.com/' }
  const UQLOAD = { Referer: 'https://uqload.com/' }

  it('tunes the rotating MP4Upload nodes (a3/a4/a6.mp4upload.com:183)', () => {
    for (const host of [
      'a3.mp4upload.com',
      'a4.mp4upload.com:183',
      'a6.mp4upload.com',
    ]) {
      expect(getUpstreamHeaders(host)).toEqual(MP4UPLOAD)
    }
  })

  it('tunes the YourUpload CDN, the vidcache.net apex and its sNNN redirect nodes', () => {
    for (const host of [
      'vidcache.net:8161',
      's171.vidcache.net:8166',
      's211.vidcache.net',
    ]) {
      expect(getUpstreamHeaders(host)).toEqual(YOURUPLOAD)
    }
  })

  it('tunes the Uqload HLS nodes (strm1.uqload.vc)', () => {
    expect(getUpstreamHeaders('strm1.uqload.vc')).toEqual(UQLOAD)
  })

  it('does not tune lookalikes or bare roots of the Spanish CDN domains', () => {
    for (const host of [
      'evilmp4upload.com',
      'mp4upload.com',
      'a3.mp4upload.com.evil.test',
      'evilvidcache.net',
      'vidcache.net.evil.test',
      'eviluqload.vc',
      'uqload.vc',
    ]) {
      expect(getUpstreamHeaders(host)).toBeUndefined()
    }
  })

  it('keeps allowing the hosts and lets the row headers override the defaults', () => {
    expect(assertUpstreamHostAllowed('a3.mp4upload.com:183')).toEqual(MP4UPLOAD)
    expect(
      mergeRowHeaders(MP4UPLOAD, { Referer: 'https://a1.mp4upload.com' })
    ).toEqual({ Referer: 'https://a1.mp4upload.com' })
  })
})

describe('storyboard CDNs (measured 2026-12-12)', () => {
  it('maps the bee storyboard CDN to the megaplay referer', () => {
    expect(getUpstreamHeaders('yaf6t.emeralddrift.world')).toEqual({
      Referer: 'https://megaplay.buzz/',
    })
  })

  it('covers the hop storyboard CDN through the krussdomi suffix', () => {
    expect(getUpstreamHeaders('subst.krussdomi.com')).toEqual({
      Referer: 'https://krussdomi.com/',
    })
  })

  it('does not tune the unreachable knob sprite host but still guards it as public', () => {
    expect(getUpstreamHeaders('spr-cdn.winghoster.site')).toBeUndefined()
    expect(isUpstreamHostAllowed('spr-cdn.winghoster.site')).toBe(true)
  })
})
