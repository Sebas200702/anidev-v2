/**
 * What each field shows while changes of it are on their way.
 *
 * @module domains/party/session/manage-ledger
 * @remarks
 * A field shows the newest change the server has not refused, else what it
 * held before them, so the screen ends with what the server accepted.
 */

export interface Field {
  /** One per role, permission or rule. */
  key: string
  value?: unknown
  /** What the change is about: its loss is told and retried. */
  isAsked: boolean
  /** Replaces older changes of the field. */
  isMark: boolean
  read?: () => unknown
  write?: (value: unknown) => void
}

interface Write {
  value: unknown
  isPending: boolean
  isRefused: boolean
}

interface Entry {
  base: unknown
  /** What was last put on screen; anything else is somebody else's news. */
  shown: unknown
  writes: Write[]
}

const entries = new Map<string, Entry>()

/** What the server is known to hold, `current` with nothing on its way. */
export const acceptedValue = (key: string, current: unknown): unknown => {
  const entry = entries.get(key)
  if (!entry) return current
  const done = entry.writes.filter((one) => !one.isPending && !one.isRefused)
  const last = done.at(-1)
  return last ? last.value : entry.base
}

const hold = (key: string, { value, read, write }: Field) => {
  if (!read || !write) return
  const current = read()
  const open = entries.get(key)
  const entry =
    open && open.shown === current
      ? open
      : { base: current, shown: current, writes: [] as Write[] }
  entries.set(key, entry)
  const mine = { value, isPending: true, isRefused: false }
  entry.writes.push(mine)
  if (current !== value) write(value)
  entry.shown = value

  return (isOk: boolean) => {
    mine.isPending = false
    mine.isRefused = !isOk
    if (read() === entry.shown) {
      const last = entry.writes.filter((one) => !one.isRefused).at(-1)
      const next = last ? last.value : entry.base
      if (next !== entry.shown) write(next)
      entry.shown = next
    }
    const isIdle = entry.writes.every((one) => !one.isPending)
    if (isIdle && entries.get(key) === entry) entries.delete(key)
  }
}

/**
 * Shows the values of a change.
 *
 * @returns What to call with the server's answer
 */
export const showFields = (code: string, fields: readonly Field[]) => {
  const settlers = fields.map((field) => hold(`${code}:${field.key}`, field))
  return (isOk: boolean) => {
    for (const settle of settlers) settle?.(isOk)
  }
}
