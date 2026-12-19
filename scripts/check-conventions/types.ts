/**
 * @module check-conventions/types
 * Shared types for the convention checker.
 */

/** One loaded source file, with comment-free views for the rules. */
export interface SourceFile {
  /** Repo-relative POSIX path, e.g. `src/lib/cache/versions.ts`. */
  path: string
  /** Raw file content. */
  content: string
  /** Content with comments blanked (line count and offsets preserved). */
  code: string
  /** `.astro` only: `code` with the frontmatter blanked (markup/template). */
  template: string
  ext: 'ts' | 'tsx' | 'astro'
  isTest: boolean
}

/** One reported problem. */
export interface Violation {
  path: string
  line: number
  rule: string
  message: string
}

/** Shared lookups available to every rule. */
export interface RuleContext {
  /** tsconfig alias prefix (`@anime`) -> repo-relative target dir. */
  aliases: Record<string, string>
  /** Every scanned path (for directory checks). */
  allPaths: string[]
}

/** A rule inspects one file and returns its violations. */
export interface Rule {
  id: string
  check(file: SourceFile, ctx: RuleContext): Violation[]
}

/** Allowlist entry: the reason is mandatory so exceptions stay reviewable. */
export interface Exemption {
  path: string
  reason: string
}
