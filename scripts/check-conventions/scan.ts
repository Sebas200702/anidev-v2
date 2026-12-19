/**
 * @module check-conventions/scan
 * Walks `src/` and builds the comment-free views each rule reads.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { SourceFile } from './types'

const EXT = /\.(ts|tsx|astro)$/

/** Blank comments but keep every newline so line numbers stay exact. */
export function stripComments(content: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, ' ')
  return content
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, blank)
    .replace(/^[ \t]*\/\/.*$/gm, blank)
}

/** Blank the `---` frontmatter of an `.astro` file, keeping line numbers. */
export function toTemplate(code: string): string {
  const m = /^(\s*---[ \t]*\n[\s\S]*?\n---[ \t]*)(\n|$)/.exec(code)
  return m ? m[1].replace(/[^\n]/g, ' ') + code.slice(m[1].length) : code
}

export function isTestPath(path: string): boolean {
  return /(^|\/)__tests__\//.test(path) || /\.test\.(ts|tsx)$/.test(path)
}

/** Build a SourceFile from a path and its content. */
export function makeSourceFile(path: string, content: string): SourceFile {
  const ext = path.slice(path.lastIndexOf('.') + 1) as SourceFile['ext']
  const code = stripComments(content)
  return {
    path,
    content,
    code,
    template: ext === 'astro' ? toTemplate(code) : code,
    ext,
    isTest: isTestPath(path),
  }
}

function walk(dir: string, out: string[]) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (EXT.test(entry.name)) out.push(full)
  }
}

/** Load every `src/**` ts/tsx/astro file (paths relative to `root`). */
export function loadFiles(root: string, ignore: string[]): SourceFile[] {
  const abs: string[] = []
  walk(join(root, 'src'), abs)
  return abs
    .map((a) => relative(root, a).replaceAll('\\', '/'))
    .filter((p) => !ignore.includes(p))
    .toSorted((a, b) => a.localeCompare(b))
    .map((p) => makeSourceFile(p, readFileSync(join(root, p), 'utf8')))
}
