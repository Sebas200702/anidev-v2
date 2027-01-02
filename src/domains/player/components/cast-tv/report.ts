/**
 * Tells the server how the TV session went, to know why one closed.
 *
 * @module domains/player/components/cast-tv/report
 * @remarks
 * A TV that kills the page runs no code, so a note is kept in storage while it
 * lives: one still there on the next start is a session that never closed.
 */
export type TvReportKind =
  'started' | 'sender-left' | 'media-error' | 'closed' | 'killed'

/** What the TV was doing. */
export interface TvMoment {
  state: string
  position: number
}

export interface TvReport extends Partial<TvMoment> {
  /** Joins the reports of one session; random, it names nobody. */
  session: string
  kind: TvReportKind
  /** Seconds since the receiver opened. */
  uptime: number
  /** Seconds since it last played. */
  sincePlaying?: number
  /** Who closed it, why the sender left, or the code of the player error. */
  reason?: string
}

interface ReporterDeps {
  post(report: TvReport): void
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  now(): number
  session: string
}

const KEY = 'anidev:tv-alive'
const NOTE_MS = 15_000
export const TV_REPORT_URL = '/api/cast-report'

const attempt = <T>(read: () => T): T | undefined => {
  try {
    return read()
  } catch {
    return undefined
  }
}

export const createReporter = (deps: ReporterDeps) => {
  const openedAt = deps.now()
  let playedAt: number | undefined
  let moment: TvMoment | undefined
  let notedAt = -Infinity
  let isClosed = false
  const secondsSince = (at: number) => Math.round((deps.now() - at) / 1000)
  const build = (kind: TvReportKind, reason?: string): TvReport => ({
    session: deps.session,
    kind,
    uptime: secondsSince(openedAt),
    ...moment,
    ...(playedAt !== undefined && { sincePlaying: secondsSince(playedAt) }),
    ...(reason && { reason }),
  })
  const report = (kind: TvReportKind, reason?: string) =>
    deps.post(build(kind, reason))
  return {
    report,
    /** The receiver opened: reports the last one too if it never closed. */
    started() {
      const left = attempt(() => JSON.parse(deps.storage.getItem(KEY) ?? ''))
      attempt(() => deps.storage.removeItem(KEY))
      if (left) deps.post({ ...left, kind: 'killed' })
      report('started')
    },
    alive(next: TvMoment) {
      if (isClosed) return
      const isNews = next.state !== moment?.state
      moment = { ...next, position: Math.round(next.position) }
      if (next.state === 'playing') playedAt = deps.now()
      if (!isNews && deps.now() - notedAt < NOTE_MS) return
      notedAt = deps.now()
      const note = JSON.stringify(build('killed'))
      attempt(() => deps.storage.setItem(KEY, note))
    },
    /** Only the first reason counts: closing fires several events. */
    closed(reason: string) {
      if (isClosed) return
      isClosed = true
      attempt(() => deps.storage.removeItem(KEY))
      report('closed', reason)
    },
  }
}

export type TvReporter = ReturnType<typeof createReporter>

/** Reporter of the real page; a report that cannot leave is dropped. */
export const pageReporter = (): TvReporter =>
  createReporter({
    post: (report) => {
      const body = JSON.stringify(report)
      const blob = new Blob([body], { type: 'application/json' })
      attempt(() => navigator.sendBeacon(TV_REPORT_URL, blob))
    },
    // Reading `localStorage` itself throws where it is blocked.
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
      removeItem: (key) => localStorage.removeItem(key),
    },
    now: () => Date.now(),
    session: Math.random().toString(36).slice(2, 12),
  })
