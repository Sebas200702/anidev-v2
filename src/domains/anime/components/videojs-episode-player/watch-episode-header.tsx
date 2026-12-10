/**
 * Episode header of the watch page: kicker, title, runtime and prev/next nav.
 *
 * @module anime/components/videojs-episode-player/watch-episode-header
 */

const navButton =
  'flex h-11 items-center rounded-[2px] border-2 px-4 font-label text-xs uppercase tracking-[0.18em] transition-colors'

interface Props {
  animeTitle: string
  episodeNumber: number
  title: string
  duration?: string | null
  aired?: string | null
  previousEpisodeHref?: string
  nextEpisodeHref?: string
}

export const WatchEpisodeHeader = ({
  animeTitle,
  episodeNumber,
  title,
  duration,
  aired,
  previousEpisodeHref,
  nextEpisodeHref,
}: Props) => (
  <div className="flex flex-wrap items-start justify-between gap-6">
    <div className="flex min-w-0 flex-col gap-2">
      <span className="font-label text-[10px] uppercase tracking-[0.2em] text-brand-300">
        {animeTitle} · Episode {episodeNumber}
      </span>
      <h1 className="font-heading text-2xl font-bold leading-tight text-neutral-50">
        {title}
      </h1>
      {(duration || aired) && (
        <p className="flex gap-2.5 text-[13px] text-neutral-400">
          {duration && <span>{duration}</span>}
          {duration && aired && <span aria-hidden="true">·</span>}
          {aired && <span>{aired}</span>}
        </p>
      )}
    </div>
    <nav aria-label="Episodes" className="flex flex-none gap-2.5">
      {previousEpisodeHref && (
        <a
          href={previousEpisodeHref}
          className={`${navButton} border-neutral-400 text-neutral-50 hover:border-neutral-50`}
        >
          ‹ Previous
        </a>
      )}
      {nextEpisodeHref && (
        <a
          href={nextEpisodeHref}
          className={`${navButton} border-brand-700 bg-brand-700 text-neutral-50 shadow-[4px_4px_0_var(--color-brand-800)] hover:bg-brand-800`}
        >
          Next ›
        </a>
      )}
    </nav>
  </div>
)
