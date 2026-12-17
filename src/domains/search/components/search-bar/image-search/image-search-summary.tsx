/**
 * What the cascade found: answering layer, confidence and the evidence.
 *
 * @module domains/search/components/search-bar/image-search/image-search-summary
 * @remarks
 * Chips use the outlined tag look of the quick-search rows (the status chip
 * frame), so the layer reads as a label, not as a button.
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { STATUS_CHIP_CLASSES } from '@utils/status'
import { LAYER_LABELS, TAG_ACCENT_CLASS } from './constants'
import { formatTimestamp } from './format'

const TAG = `${STATUS_CHIP_CLASSES.root} text-on-surface`

/** Layer + confidence tags, trace.moe scene, detections and LLM hint. */
export function ImageSearchSummary({ result }: { result: ImageSearchResult }) {
  const hint = result.llmHint
  const seriesMatch = !result.confident && result.franchise !== undefined
  return (
    <div className="flex flex-col gap-3 px-3 pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className={TAG}>Layer: {LAYER_LABELS[result.layer]}</span>
        {result.layer !== 'none' ? (
          <span
            className={
              result.confident ? TAG_ACCENT_CLASS : STATUS_CHIP_CLASSES.root
            }
          >
            {result.confident
              ? 'High confidence'
              : seriesMatch
                ? 'Series match'
                : 'Low confidence'}
          </span>
        ) : null}
        {result.traceMoe ? (
          <span className="font-label text-on-surface-muted text-[11px] tracking-[0.08em] uppercase">
            {result.traceMoe.episode !== null
              ? `Ep ${result.traceMoe.episode} · `
              : ''}
            {formatTimestamp(result.traceMoe.from)}–
            {formatTimestamp(result.traceMoe.to)} ·{' '}
            {Math.round(result.traceMoe.similarity * 100)}% match
          </span>
        ) : null}
      </div>

      {result.detections.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {result.detections.flatMap((detection) =>
            detection.characters.map((char) => (
              <span
                key={`${detection.box.join(',')}-${char.work}-${char.character}`}
                className={TAG}
              >
                {char.character}
                {char.work ? (
                  <span className="text-on-surface-subtle"> · {char.work}</span>
                ) : null}
              </span>
            ))
          )}
        </div>
      ) : null}

      {hint && (hint.animeTitle || hint.characterName) ? (
        <p className="text-on-surface-muted text-xs">
          Detected:{' '}
          <span className="text-on-surface">
            {[hint.animeTitle, hint.characterName].filter(Boolean).join(' — ')}
          </span>
        </p>
      ) : null}
    </div>
  )
}
