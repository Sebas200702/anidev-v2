/**
 * MusicLyricsEmpty — the no-lyrics and could-not-load states of the lyrics.
 *
 * @module domains/music/components/music-lyrics/MusicLyricsEmpty
 * @remarks Both offer "Buscar de nuevo"; the button is disabled while it searches.
 */

export interface MusicLyricsEmptyProps {
  title: string
  status: 'empty' | 'error' | 'loading'
  onRetry: () => void
}

export function MusicLyricsEmpty({
  title,
  status,
  onRetry,
}: MusicLyricsEmptyProps) {
  const isError = status === 'error'
  return (
    <div className="border-border-strong rounded-editorial flex flex-col items-start gap-2 border-2 border-dashed p-6">
      <h3 className="font-heading text-on-surface text-base font-bold">
        {isError ? 'No pudimos cargar la letra' : 'Aún no hay letra'}
      </h3>
      <p className="text-on-surface-muted text-sm">
        {isError
          ? 'Inténtalo de nuevo en un momento.'
          : `Todavía no tenemos la letra de «${title}».`}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={status === 'loading'}
        className="button-secondary mt-1 h-9 px-3 text-[11px]"
      >
        {status === 'loading' ? 'Buscando…' : 'Buscar de nuevo'}
      </button>
    </div>
  )
}
