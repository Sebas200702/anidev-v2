/**
 * ZoomMinimap — viewport map and "Reset zoom" pill shown while zoomed.
 *
 * @module domains/player/components/MangaReader/ZoomMinimap
 * @remarks
 * Mockup FIG. 19: a 64px thumbnail of the page with the visible part
 * outlined, bottom right, and the pill that returns to the fit mode.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import type { FractionRect } from '@player/utils/manga-zoom'
import { IconRefresh } from '@tabler/icons-react'

/** Props of {@link ZoomMinimap}. */
export interface ZoomMinimapProps {
  url: string
  rect: FractionRect
  onReset: () => void
}

const percent = (value: number) => `${Number((value * 100).toFixed(2))}%`

/** Minimap plus reset pill. */
export function ZoomMinimap({
  url,
  rect,
  onReset,
}: Readonly<ZoomMinimapProps>) {
  return (
    <>
      <button
        type="button"
        onClick={onReset}
        className="font-label bg-surface/80 rounded-editorial focus-visible:outline-focus absolute bottom-5 left-1/2 z-20 inline-flex h-9 -translate-x-1/2 cursor-pointer items-center gap-2 border-2 border-neutral-50 px-4 text-11 tracking-[0.18em] whitespace-nowrap text-neutral-50 uppercase backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <IconRefresh aria-hidden="true" className="size-4" />
        {clientText('Reset zoom')}
      </button>
      <div
        data-manga-minimap
        aria-hidden="true"
        className="bg-surface/85 rounded-editorial pointer-events-none absolute right-3 bottom-5 z-20 aspect-[2/3] w-16 border border-neutral-400"
      >
        <Picture
          imageUrl={url}
          alt=""
          loading="eager"
          fetchPriority="auto"
          optimize={false}
          placeholder={false}
          draggable={false}
          imageStyles="size-full"
          imgStyles="opacity-50"
        />
        <i
          className="border-brand-300 bg-brand-300/15 absolute border-2"
          style={{
            left: percent(rect.left),
            top: percent(rect.top),
            width: percent(rect.width),
            height: percent(rect.height),
          }}
        />
      </div>
    </>
  )
}
