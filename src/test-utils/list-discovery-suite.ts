/**
 * Test helper: shared suite for the additive list-discovery params (`popularity` sort and the
 * `yearFrom` / `yearTo` era range) that anime and manga lists both expose.
 *
 * @module test-utils/list-discovery-suite
 */
import { describe, expect, it } from 'vitest'

type DiscoveryParamsSuite = {
  /** Label used in the `describe` titles, e.g. `anime`. */
  label: string
  /** Renders the lower-cased ORDER BY SQL for a sort filter. */
  orderSql: (filters: { sort: 'popularity' }) => string
  /** Renders the WHERE SQL and bound params for a year-range filter. */
  whereSql: (filters: {
    yearFrom: number
    yearTo: number
    parentalVariant: 'full'
  }) => { sql: string; params: unknown[] }
  /** Maps raw list query params to repository filters. */
  mapFilters: (params: {
    page: number
    limit: number
    yearFrom: number
    yearTo: number
  }) => unknown
  /** Request schema of the list route. */
  requestSchema: { safeParse: (input: unknown) => { success: boolean } }
  /** Pattern the popularity ORDER BY SQL must match. */
  popularityOrder: RegExp
  /** Range bound into the WHERE clause. */
  sqlRange: [number, number]
  /** Range passed through the filter mapper. */
  mapperRange: [number, number]
}

/**
 * Registers the popularity-sort and year-range cases for one list domain.
 *
 * @param suite - Domain-specific SQL renderers, mapper, schema and expected values.
 */
export const describeDiscoveryParams = (suite: DiscoveryParamsSuite): void => {
  const { label, sqlRange, mapperRange } = suite

  describe(`${label} list — popularity sort`, () => {
    it('orders by members, most popular first, unknown last', () => {
      expect(suite.orderSql({ sort: 'popularity' })).toMatch(
        suite.popularityOrder
      )
    })
  })

  describe(`${label} list — year range`, () => {
    it('bounds the year on both ends', () => {
      const { sql, params } = suite.whereSql({
        yearFrom: sqlRange[0],
        yearTo: sqlRange[1],
        parentalVariant: 'full',
      })

      expect(sql).toMatch(/"year" >= \$\d+/)
      expect(sql).toMatch(/"year" <= \$\d+/)
      expect(params).toEqual(expect.arrayContaining(sqlRange))
    })

    it('passes the range through the filter mapper', () => {
      const filters = suite.mapFilters({
        page: 1,
        limit: 10,
        yearFrom: mapperRange[0],
        yearTo: mapperRange[1],
      })

      expect(filters).toMatchObject({
        yearFrom: mapperRange[0],
        yearTo: mapperRange[1],
      })
    })

    it('rejects a range whose start is after its end', () => {
      const parsed = suite.requestSchema.safeParse({
        query: { yearFrom: '2020', yearTo: '2010' },
      })

      expect(parsed.success).toBe(false)
    })

    it('accepts popularity sort with a range at the request edge', () => {
      const parsed = suite.requestSchema.safeParse({
        query: { sort: 'popularity', yearFrom: '2013', yearTo: '2019' },
      })

      expect(parsed.success).toBe(true)
    })
  })
}
