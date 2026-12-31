/**
 * Whether a text holds the name of a work: the one way to compare them. Pure.
 *
 * @module domains/news/utils/source-claims/work-names
 */
import { holds } from './words'

/** `MONOGATARI Series: OFF & MONSTER Season`: before a colon it adds nothing. */
const SERIES = /(?<=[\p{L}\p{N}]\s+)series\s*:/giu

const plain = (text: string) => text.normalize('NFKC').replace(SERIES, ' ')

/** Every other word counts: another part or season is another work. */
export const holdsWork = (text: string, name: string): boolean =>
  holds(text, name) || holds(plain(text), plain(name))
