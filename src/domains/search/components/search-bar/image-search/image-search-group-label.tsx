/**
 * Section label of a result list: label, hairline and zero-padded count.
 *
 * @module domains/search/components/search-bar/image-search/image-search-group-label
 * @remarks
 * Same markup as the quick-search `makeLabel` (the All tab's catalog groups).
 */

/** `<h3>` rendered as `LABEL ———— 02`. */
export function ImageSearchGroupLabel({
  label,
  total,
}: {
  label: string
  total: number
}) {
  return (
    <h3 className="flex items-center gap-3 px-3 pt-4 pb-2">
      <span className="plate-label truncate">{label}</span>
      <span aria-hidden="true" className="bg-border h-px flex-1" />
      <span className="plate-label text-[10px]">
        {String(total).padStart(2, '0')}
      </span>
    </h3>
  )
}
