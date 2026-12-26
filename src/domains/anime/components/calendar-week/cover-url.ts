/**
 * Sized images of the calendar, built the same way by the server and the
 * browser so an unchanged image is never swapped and downloaded again.
 *
 * @module domains/anime/components/calendar-week/cover-url
 */
import { mediaWidthsUpTo, toSizedMediaUrl } from '@utils/media-variant'

/** A day tab draws its covers 30px wide. */
export const dayCoverUrl = (url: string): string => toSizedMediaUrl(url, 96)

/** The next-on-air poster is drawn 96px wide. */
export const nextPosterUrl = (url: string): string => toSizedMediaUrl(url, 240)

/** Candidates of the next-on-air background art. */
export const NEXT_ART_WIDTHS = mediaWidthsUpTo(1280)
