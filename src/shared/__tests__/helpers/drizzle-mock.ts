/**
 * Test helper: a chainable Drizzle query-builder stub.
 *
 * @module shared/__tests__/helpers/drizzle-mock
 * @remarks
 * Repositories build queries as `db.select().from().where()...` and `await` the result. This
 * returns a thenable proxy whose every method returns itself, so any chain length resolves to the
 * configured value. Not a test file (no `.test` suffix) — imported by repository tests.
 */

/**
 * Builds a chainable thenable that resolves to `value` regardless of the chain of methods called.
 *
 * @param value - The value the awaited chain resolves to (usually a rows array)
 */
export const chainResolving = <T>(value: T): T => {
  const proxy: unknown = new Proxy(() => {}, {
    get(_target, prop) {
      if (prop === 'then') {
        return (resolve: (v: T) => void, reject: (e: unknown) => void) =>
          Promise.resolve(value).then(resolve, reject)
      }
      if (prop === 'catch') {
        return (reject: (e: unknown) => void) =>
          Promise.resolve(value).catch(reject)
      }
      if (prop === 'finally') {
        return (cb: () => void) => Promise.resolve(value).finally(cb)
      }
      return () => proxy
    },
    apply() {
      return proxy
    },
  })
  return proxy as T
}

/** Throws synchronously — use as a query-builder entry mock to hit repository `catch` blocks. */
export const throwOnQuery = () => {
  throw new Error('db connection failed')
}

/**
 * Like {@link chainResolving}, but records the arguments of the last call to
 * each chained method so a test can assert on `where`, `values`, `orderBy`…
 *
 * @param value - What awaiting the chain resolves to
 * @returns The chain plus the recorded `calls` (method name → last arguments)
 */
export const chainRecording = <T>(value: T) => {
  const calls: Record<string, unknown[]> = {}
  const chain: unknown = new Proxy(() => {}, {
    get(_target, prop: string) {
      if (prop === 'then') {
        return (resolve: (v: T) => void, reject: (e: unknown) => void) =>
          Promise.resolve(value).then(resolve, reject)
      }
      return (...args: unknown[]) => {
        calls[prop] = args
        return chain
      }
    },
  })
  return { chain: chain as never, calls }
}

/** Column-level operator stubs that expose their arguments as plain data. */
const columnOperatorStubs = {
  eq: (column: { name: string }, value: unknown) => ({
    eq: [column.name, value],
  }),
  asc: (column: { name: string }) => ({ asc: column.name }),
  inArray: (column: { name: string }, values: unknown[]) => ({
    inArray: [column.name, values],
  }),
}

/**
 * Builds a `drizzle-orm` mock module: the real exports with the named
 * operators swapped for data-returning stubs, so `where`/`orderBy` arguments
 * are assertable. Use inside `vi.mock('drizzle-orm', ...)`.
 *
 * @param actual - The real `drizzle-orm` module
 * @param operators - Operators to stub
 */
export const withColumnOperators = <T extends object>(
  actual: T,
  operators: (keyof typeof columnOperatorStubs)[]
) => ({
  ...actual,
  ...Object.fromEntries(
    operators.map((name) => [name, columnOperatorStubs[name]])
  ),
})
