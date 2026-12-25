/**
 * Public command API of the player domain.
 *
 * @module domains/player/commands
 */
export { addToQueue } from './add-to-queue'
export { addWithFeedback } from './add-with-feedback'
export type { AddFeedbackOptions } from './add-with-feedback'
export { clearHistory, clearUpNext } from './clear-queue'
export { closePlayer } from './close-player'
export { dispatch, resetTransport, setTransport } from './dispatch'
export { prepareToPlay } from './prepare-to-play'
export { removeFromQueue } from './remove-from-queue'
export { playMangaChapter } from './play-manga'
export { playMusic } from './play-music'
export { playMusicList, queueMusicFollowing } from './play-music-list'
export type { PlayMusicOptions } from './play-music'
export { playTrailer } from './play-trailer'
export type { PlayTrailerInput, PlayTrailerOptions } from './play-trailer'
export type { CommandInput } from './envelope'
