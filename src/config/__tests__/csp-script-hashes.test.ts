/**
 * Fails when an inline script body changes without its CSP hash.
 *
 * @module config/__tests__/csp-script-hashes
 * @remarks
 * Rebuilds each inline script exactly as Astro renders it (`define:vars`
 * wraps the body in `(function(){const names = …;\n<body>})();`) and checks
 * its SHA-256 is in the report-only policy.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))

import { CSP_SCRIPT_HASHES } from '@config/csp-script-hashes'
import { buildReportOnlyContentSecurityPolicy } from '@config/security-headers'
import {
  DISCOVER_MARKS_NAMES,
  DISPLAY_MARKS_NAMES,
  LANGUAGE_MARKS_NAMES,
  SETTINGS_BOOT_NAMES,
} from '@settings/components/settings-boot/boot-names'
import { ROOM_REDIRECT_NAMES } from '@layouts/components/room-redirect/names'
import { FIRST_LOAD_SCRIPT } from '@components/navigation-progress/first-load'
import { getDefaultClientDirectives } from '@astrojs/runtime/_internal/core/client-directive/default.js'
import astroIslandPrebuilt from '@astrojs/runtime/_internal/server/astro-island.prebuilt.js'

const hash = (body: string) =>
  `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`

/** Text between the opening tag and the last `</script>` of a source file. */
const bodyOf = (file: string, open: string, close = '</script>') => {
  const source = readFileSync(file, 'utf8')
  const start = source.indexOf(open)
  expect(start, `${open} in ${file}`).toBeGreaterThanOrEqual(0)
  const from = start + open.length
  return source.slice(from, source.indexOf(close, from))
}

/** What Astro renders for `<script is:inline define:vars={{ names }}>`. */
const withVars = (names: unknown, body: string) =>
  `(function(){const names = ${JSON.stringify(names).replace(/</g, '\\u003c')};\n${body}})();`

const BOOT_DIR = 'src/domains/settings/components/settings-boot'
const VARS_OPEN = '<script is:inline define:vars={{ names }}>'

const rendered = {
  'theme boot (base-layout.astro)': bodyOf(
    'src/layouts/base-layout.astro',
    '<script is:inline>'
  ),
  'settings-boot.astro': withVars(
    SETTINGS_BOOT_NAMES,
    bodyOf(`${BOOT_DIR}/settings-boot.astro`, VARS_OPEN)
  ),
  'discover-marks.astro': withVars(
    DISCOVER_MARKS_NAMES,
    bodyOf(`${BOOT_DIR}/discover-marks.astro`, VARS_OPEN)
  ),
  'display-marks.astro': withVars(
    DISPLAY_MARKS_NAMES,
    bodyOf(`${BOOT_DIR}/display-marks.astro`, VARS_OPEN)
  ),
  'language-marks.astro': withVars(
    LANGUAGE_MARKS_NAMES,
    bodyOf(`${BOOT_DIR}/language-marks.astro`, VARS_OPEN)
  ),
  'room-redirect.astro': withVars(
    ROOM_REDIRECT_NAMES,
    bodyOf(
      'src/layouts/components/room-redirect/room-redirect.astro',
      VARS_OPEN
    )
  ),
  'FIRST_LOAD_SCRIPT (navigation-progress)': FIRST_LOAD_SCRIPT,
}

const astroRuntime = {
  'astro-island element': astroIslandPrebuilt,
  ...Object.fromEntries(
    [...getDefaultClientDirectives()].map(([name, body]) => [
      `client:${name} directive`,
      body,
    ])
  ),
}

describe('inline script hashes', () => {
  it.each(Object.entries(astroRuntime))(
    'lists the hash of the Astro %s script',
    (_name, body) => {
      expect(CSP_SCRIPT_HASHES).toContain(hash(body))
    }
  )

  it.each(Object.entries(rendered))('lists the hash of %s', (_name, body) => {
    expect(CSP_SCRIPT_HASHES).toContain(hash(body))
  })

  it('lists nothing else and nothing twice', () => {
    // + the development island script, which never ships in a build.
    expect(CSP_SCRIPT_HASHES).toHaveLength(
      Object.keys(rendered).length + Object.keys(astroRuntime).length + 1
    )
    expect(new Set(CSP_SCRIPT_HASHES).size).toBe(CSP_SCRIPT_HASHES.length)
  })

  it('puts every hash in the report-only script-src', () => {
    const scriptSrc = buildReportOnlyContentSecurityPolicy()
      .split('; ')
      .find((directive) => directive.startsWith('script-src'))
    for (const value of CSP_SCRIPT_HASHES) expect(scriptSrc).toContain(value)
  })
})
