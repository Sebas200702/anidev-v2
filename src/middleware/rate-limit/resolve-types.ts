/** Resolved rate-limit bucket for a request. @module middleware/rate-limit/resolve-types */
export interface ResolvedRateLimit {
  keys: string[]
  limit: number
  store?: 'memory'
}
