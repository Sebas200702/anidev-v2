/**
 * One round at a time across containers: a session advisory lock on its own
 * connection, released by closing it (also when the process dies).
 *
 * @module scripts/news/worker/lock
 */
import { Client } from 'pg'
import type { WorkerDeps } from './loop'

export const advisoryLock =
  (connectionString: string): WorkerDeps['withLock'] =>
  async (work) => {
    const db = new Client({ connectionString })
    // A dropped idle connection must not crash the worker.
    db.on('error', () => {})
    await db.connect()
    try {
      const { rows } = await db.query(
        "SELECT pg_try_advisory_lock(hashtext('news:compose-worker')) AS held"
      )
      if (!rows[0]?.held) return { ran: false }
      return { ran: true, value: await work() }
    } finally {
      await db.end()
    }
  }
