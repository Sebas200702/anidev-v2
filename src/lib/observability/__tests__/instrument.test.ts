/**
 * Tests for the pool and Redis timing instrumentation.
 *
 * @module lib/observability/__tests__/instrument
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getRequestTiming,
  instrumentPoolTiming,
  instrumentRedisTiming,
  runWithRequestTiming,
} from '@lib/observability/request-timing'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('wrapper return-value contract', () => {
  const unhandled = vi.fn()
  beforeEach(() => process.on('unhandledRejection', unhandled))
  afterEach(() => {
    process.off('unhandledRejection', unhandled)
    unhandled.mockClear()
  })

  it('returns the exact original result outside a request', () => {
    const result = Promise.resolve('x')
    const redis = { sendCommand: vi.fn((_command: unknown) => result) }
    instrumentRedisTiming(redis)
    expect(redis.sendCommand({})).toBe(result)
  })

  it('returns the same promise inside a request and records on settle', async () => {
    const result = Promise.resolve('x')
    const redis = { sendCommand: vi.fn((_command: unknown) => result) }
    instrumentRedisTiming(redis)
    await runWithRequestTiming(async () => {
      const returned = redis.sendCommand({})
      expect(returned).toBe(result)
      await returned
      await tick()
      expect(getRequestTiming()?.cache.count).toBe(1)
    })
  })

  it('keeps the original rejection and adds no unhandled rejection', async () => {
    const boom = new Error('boom')
    const result = Promise.reject(boom)
    const redis = { sendCommand: vi.fn((_command: unknown) => result) }
    instrumentRedisTiming(redis)
    await runWithRequestTiming(async () => {
      const returned = redis.sendCommand({}) as Promise<unknown>
      expect(returned).toBe(result)
      await expect(returned).rejects.toBe(boom)
      await tick()
      expect(getRequestTiming()?.cache.count).toBe(1)
    })
    await tick()
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('passes non-thenable results through untouched', async () => {
    const submittable = { submit: () => undefined }
    const pool = { query: vi.fn((_sql: string) => submittable) }
    instrumentPoolTiming(pool)
    await runWithRequestTiming(async () => {
      expect(pool.query('select 1')).toBe(submittable)
      expect(getRequestTiming()?.db.count).toBe(0)
    })
  })

  it('does not wrap callback-style pool queries', async () => {
    const cb = vi.fn()
    const pool = { query: vi.fn() }
    const original = pool.query
    instrumentPoolTiming(pool)
    await runWithRequestTiming(async () => {
      pool.query('select 1', cb)
      expect(original).toHaveBeenCalledWith('select 1', cb)
      expect(getRequestTiming()?.db.count).toBe(0)
    })
  })
})

describe('instrumentPoolTiming', () => {
  it('times pool.query and returns the original result', async () => {
    const pool = { query: vi.fn().mockResolvedValue({ rows: [1] }) }
    instrumentPoolTiming(pool)
    await runWithRequestTiming(async () => {
      await expect(pool.query('select 1')).resolves.toEqual({ rows: [1] })
      expect(getRequestTiming()?.db.count).toBe(1)
    })
  })

  it('rethrows query errors unchanged and still records', async () => {
    const boom = new Error('db down')
    const pool = { query: vi.fn().mockRejectedValue(boom) }
    instrumentPoolTiming(pool)
    await runWithRequestTiming(async () => {
      await expect(pool.query('select 1')).rejects.toBe(boom)
      expect(getRequestTiming()?.db.count).toBe(1)
    })
  })

  it('times queries made on connected clients', async () => {
    const client = { query: vi.fn().mockResolvedValue('r') }
    const pool = { query: vi.fn(), connect: vi.fn().mockResolvedValue(client) }
    instrumentPoolTiming(pool)
    await runWithRequestTiming(async () => {
      const connected = await pool.connect()
      await connected.query('select 1')
      expect(getRequestTiming()?.db.count).toBe(1)
    })
  })

  it('is a no-op for objects without the instrumented methods', () => {
    expect(() => instrumentPoolTiming({})).not.toThrow()
  })
})

describe('instrumentRedisTiming', () => {
  it('times sendCommand and rethrows errors', async () => {
    const boom = new Error('redis down')
    const sendCommand = vi
      .fn()
      .mockResolvedValueOnce('OK')
      .mockRejectedValueOnce(boom)
    const redis = { sendCommand }
    instrumentRedisTiming(redis)
    await runWithRequestTiming(async () => {
      await expect(redis.sendCommand({})).resolves.toBe('OK')
      await expect(redis.sendCommand({})).rejects.toBe(boom)
      expect(getRequestTiming()?.cache.count).toBe(2)
    })
  })

  it('is a no-op for objects without sendCommand', () => {
    expect(() => instrumentRedisTiming({})).not.toThrow()
  })
})
