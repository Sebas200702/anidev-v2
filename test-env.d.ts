/**
 * Types for the specs: `bun test` serves `'vitest'` imports natively. Only the
 * test declarations are pulled in: `@types/bun` would replace the global
 * `fetch` type of the app.
 */
/// <reference path="./node_modules/bun-types/test.d.ts" />

declare module 'vitest' {
  export * from 'bun:test'
}

declare module 'bun:test' {
  // Vitest's matchers take any expected value; Bun's demand the actual's type.
  interface Matchers<T> {
    toBe(expected: unknown): void
    toEqual(expected: unknown): void
    toStrictEqual(expected: unknown): void
    toContain(expected: unknown): void
    toContainEqual(expected: unknown): void
  }
}

// What `scripts/test/preload.ts` uses.
declare module 'bun' {
  export function plugin(options: {
    name: string
    setup(build: {
      onLoad(
        match: { filter: RegExp },
        load: (args: { path: string }) => Promise<{
          exports: Record<string, unknown>
          loader: 'object'
        }>
      ): void
    }): void
  }): void
}

export {}
