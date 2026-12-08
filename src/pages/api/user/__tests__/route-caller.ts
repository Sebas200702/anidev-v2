/**
 * Shared route-invocation helper for authenticated `/api/user/*` route tests.
 *
 * @module pages/api/user/__tests__/route-caller
 */
type RouteFn = (ctx: unknown) => Promise<Response>

export interface CallOptions {
  method?: string
  query?: string
  body?: unknown
  locals?: Record<string, unknown>
}

const signedIn = { user: { id: 'u1' } }

export const createUserRouteCaller =
  (path: string) =>
  (
    route: unknown,
    { method = 'GET', query = '', body, locals = signedIn }: CallOptions = {}
  ): Promise<Response> =>
    (route as RouteFn)({
      request: new Request(`http://localhost:4321${path}${query}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      params: {},
      locals,
    })
