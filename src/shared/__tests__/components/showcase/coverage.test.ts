import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SHOWCASE_EXCLUDED } from '@components/showcase/excluded'

const ROOT = fileURLToPath(new URL('../../../../..', import.meta.url))
const SRC = join(ROOT, 'src')

const dirs = (path: string) =>
  existsSync(path)
    ? readdirSync(path).filter((name) =>
        statSync(join(path, name)).isDirectory()
      )
    : []

const files = (path: string): string[] =>
  existsSync(path)
    ? readdirSync(path).flatMap((name) => {
        const full = join(path, name)
        return statSync(full).isDirectory()
          ? files(full)
          : full.endsWith('.ts')
            ? [full]
            : []
      })
    : []

const kebab = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/** `owner/folder` of every presentational component folder (one with an `.astro`). */
const componentFolders = (): { key: string; dir: string }[] => {
  const roots = [
    { owner: 'shared', dir: join(SRC, 'shared/components') },
    ...dirs(join(SRC, 'domains')).map((domain) => ({
      owner: domain,
      dir: join(SRC, 'domains', domain, 'components'),
    })),
  ]
  return roots.flatMap(({ owner, dir }) =>
    dirs(dir)
      .filter((name) => name !== 'showcase')
      .filter((name) =>
        readdirSync(join(dir, name)).some((file) => file.endsWith('.astro'))
      )
      .map((name) => ({ key: `${owner}/${name}`, dir: join(dir, name) }))
  )
}

const registrySource = [
  ...files(join(SRC, 'shared/components/showcase')),
  ...dirs(join(SRC, 'domains')).flatMap((domain) =>
    files(join(SRC, 'domains', domain, 'showcase'))
  ),
]
  .filter((file) => !file.endsWith('excluded.ts'))
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')

const exportedNames = (dir: string): string[] => {
  const index = join(dir, 'index.ts')
  if (!existsSync(index)) return []
  return [...readFileSync(index, 'utf8').matchAll(/\b([A-Z][A-Za-z0-9]+)\b/g)]
    .map((match) => match[1])
    .filter((name): name is string => name !== undefined)
}

const isRegistered = (folder: string, dir: string) => {
  const name = folder.split('/')[1] ?? ''
  if (new RegExp(`components/${name}(['/]|$)`, 'm').test(registrySource)) {
    return true
  }
  if (registrySource.includes(`'${kebab(name)}'`)) return true
  return exportedNames(dir).some((exported) =>
    new RegExp(`component: ${exported}\\b`).test(registrySource)
  )
}

describe('showcase coverage', () => {
  const folders = componentFolders()
  const excluded = new Map(
    SHOWCASE_EXCLUDED.map(({ folder, reason }) => [folder, reason])
  )

  it('finds the component folders', () => {
    expect(folders.length).toBeGreaterThan(50)
  })

  it('registers or excludes every presentational component folder', () => {
    const missing = folders
      .filter(({ key, dir }) => !excluded.has(key) && !isRegistered(key, dir))
      .map(({ key }) => key)
    expect(
      missing,
      'Add a showcase entry (see AGENTS.md) or list the folder in SHOWCASE_EXCLUDED with a reason'
    ).toEqual([])
  })

  it('keeps the exclusion list honest', () => {
    const known = new Set(folders.map(({ key }) => key))
    for (const { folder, reason } of SHOWCASE_EXCLUDED) {
      expect(known.has(folder), `${folder} is not a component folder`).toBe(
        true
      )
      expect(reason.trim().length, `${folder} needs a reason`).toBeGreaterThan(
        0
      )
    }
  })

  it('does not exclude a folder that has an entry', () => {
    const stale = folders
      .filter(({ key, dir }) => excluded.has(key) && isRegistered(key, dir))
      .map(({ key }) => key)
    expect(stale).toEqual([])
  })
})
