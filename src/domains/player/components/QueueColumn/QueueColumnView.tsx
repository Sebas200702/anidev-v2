/**
 * QueueColumnView — the side queue beside a docked player, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueColumnView
 * @remarks
 * Heading with the totals, then the groups "Reproduciendo", "A continuación"
 * and "Historial" (shared-patterns 15.2). Read-only for now.
 */
import { QueueRow, type QueueRowData } from './QueueRow'

/** Props of {@link QueueColumnView}. */
export interface QueueColumnViewProps {
  current?: QueueRowData
  upcoming: QueueRowData[]
  history: QueueRowData[]
  /** Right side of the heading, for example `9 ítems · 52 min`. */
  summary: string
  onSelect: (uid: string) => void
}

interface GroupProps {
  title: string
  rows: QueueRowData[]
  onSelect: (uid: string) => void
}

function Group({ title, rows, onSelect }: GroupProps) {
  if (rows.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
        {title}
      </h3>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <QueueRow key={row.uid} {...row} onSelect={onSelect} />
        ))}
      </ul>
    </section>
  )
}

/** Queue column with its three groups. */
export function QueueColumnView({
  current,
  upcoming,
  history,
  summary,
  onSelect,
}: QueueColumnViewProps) {
  const isEmpty = !current && upcoming.length === 0 && history.length === 0
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3 border-b border-neutral-900 pb-2">
        <h2 className="font-heading text-sm tracking-[0.18em] uppercase">
          Cola
        </h2>
        <span className="font-label text-[11px] text-neutral-400">
          {summary}
        </span>
      </div>
      {isEmpty ? (
        <p className="text-on-surface-muted text-sm">
          La cola está vacía. Agrega canciones para escucharlas a continuación.
        </p>
      ) : (
        <>
          <Group
            title="Reproduciendo"
            rows={current ? [current] : []}
            onSelect={onSelect}
          />
          <Group
            title={`A continuación · ${upcoming.length}`}
            rows={upcoming}
            onSelect={onSelect}
          />
          <Group
            title={`Historial · ${history.length}`}
            rows={history}
            onSelect={onSelect}
          />
        </>
      )}
    </div>
  )
}
