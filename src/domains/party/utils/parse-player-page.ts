/**
 * Tells which song, episode or chapter a page of the site plays.
 *
 * @module domains/party/utils/parse-player-page
 */

/** What a playback page is about. */
export type PlayerPage =
  | { kind: 'episode'; resourceId: string; malId: number; number: number }
  | { kind: 'manga'; resourceId: string; malId: number; chapterId: string }
  | { kind: 'music'; resourceId: string; musicId: number }

const EPISODE = /^\/anime\/(\d{1,9})\/episode\/(\d{1,9})\/?$/
const CHAPTER = /^\/manga\/(\d{1,9})\/chapter\/(n?[\d.]{1,20})\/?$/
const SONG = /^\/music\/(\d{1,9})(?:\/[^/]*)?\/?$/

/** Matches any playback page, for the script that runs before the paint. */
export const PLAYER_PAGE_PATTERN = [EPISODE, CHAPTER, SONG]
  .map(({ source }) => source)
  .join('|')

/** @param pathname - Without query nor hash; any other page is `undefined` */
export const parsePlayerPage = (pathname: string): PlayerPage | undefined => {
  const episode = EPISODE.exec(pathname)
  if (episode) {
    const malId = Number(episode[1])
    const number = Number(episode[2])
    const resourceId = `episode:${malId}:${number}`
    return { kind: 'episode', resourceId, malId, number }
  }
  const chapter = CHAPTER.exec(pathname)
  if (chapter) {
    const [, malId, chapterId] = chapter
    const resourceId = `manga:${chapterId}`
    return { kind: 'manga', resourceId, malId: Number(malId), chapterId }
  }
  const song = SONG.exec(pathname)
  if (!song) return undefined
  const musicId = Number(song[1])
  return { kind: 'music', resourceId: `music:${musicId}`, musicId }
}
