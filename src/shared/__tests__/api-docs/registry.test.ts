import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { API_REGISTRY } from '../../../pages/_docs-registry'

const apiDir = join(process.cwd(), 'src/pages/api')

/** `/anime/:malId/full` -> candidate route files under `src/pages/api`. */
const routeFiles = (path: string) => {
  const base = join(
    apiDir,
    ...path
      .slice(1)
      .split('/')
      .map((s) => s.replace(/^:(.+)$/, '[$1]'))
  )
  return [`${base}.ts`, join(base, 'index.ts')]
}

describe('API docs registry', () => {
  it('documents unique endpoints', () => {
    const ids = API_REGISTRY.map((entry) => entry.doc.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(API_REGISTRY.map((entry) => [entry.doc.path, entry] as const))(
    '%s exists as a GET route file',
    (_path, entry) => {
      const file = routeFiles(entry.doc.path).find(existsSync)
      expect(file, `no route file for ${entry.doc.path}`).toBeDefined()
      expect(readFileSync(file as string, 'utf8')).toMatch(/export const GET\b/)
    }
  )

  it.each(API_REGISTRY.map((entry) => [entry.doc.path, entry] as const))(
    '%s describes every schema field and nothing else',
    (_path, { doc, spec }) => {
      const missing = doc.params
        .filter((p) => !p.description)
        .map((p) => p.name)
      expect(missing, 'undocumented params').toEqual([])
      const names = new Set(doc.params.map((p) => p.name))
      const stale = Object.keys(spec.descriptions).filter((k) => !names.has(k))
      expect(stale, 'descriptions for params the schema no longer has').toEqual(
        []
      )
    }
  )

  it.each(API_REGISTRY.map((entry) => [entry.doc.path, entry] as const))(
    '%s example only uses real params and fills every path param',
    (_path, { doc }) => {
      const query = new Set(
        doc.params.filter((p) => p.in === 'query').map((p) => p.name)
      )
      for (const key of Object.keys(doc.example.query))
        expect(query.has(key)).toBe(true)
      for (const param of doc.params.filter((p) => p.in === 'path')) {
        expect(doc.example.path[param.name]).toBeTruthy()
      }
    }
  )
})
