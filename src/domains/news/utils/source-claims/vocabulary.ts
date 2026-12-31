/**
 * The words of the hard-data rules.
 *
 * @module domains/news/utils/source-claims/vocabulary
 */
const list = (text: string) => text.trim().split(/\s+/)

/** Lines that tell background: they back no news. */
export const CONTEXT = /^(known before|context|detail|plot|premise)\b/i

/** One event each, whatever the tense. */
export const EVENT_GROUPS = [
  'join joins joined joining',
  'return returns returned returning',
  'sequel sequels',
  'prequel prequels',
  'spin spinoff',
  'remake remakes remade',
  'reboot reboots rebooted',
  'revival revived',
  'renewed renewal greenlit',
  'final finale',
  'end ends ended ending',
  'delay delays delayed postpone postpones postponed postponement',
  'cancel cancels cancelled canceled cancellation discontinued halted',
  'hiatus',
  'die dies died dying death dead deceased passed',
  'retire retires retired retiring retirement',
  'resign resigns resigned resignation steps stepped stepping',
  'replace replaces replaced replacing replacement recast',
  'leave leaves leaving left exit exits exited',
  'depart departs departed departure',
  'award awards awarded won wins winner nominated nomination',
  'arrest arrests arrested charged accused convicted',
  'lawsuit sued scandal fraud',
  'apologize apologizes apologized apology',
  'fired dismissed suspended',
  'ill illness hospitalized diagnosed injured injury surgery cancer',
  'married marries marriage wedding divorce divorced pregnant pregnancy',
  'acquired acquires acquisition bankrupt bankruptcy',
].map(list)

/** Words that say an event of ours, which a page says its own way. */
export const SAID_AS: Record<string, string[]> = {
  join: ['additional', 'added', 'adds', 'newly'],
  return: ['sequel', 'renewed', 'renewal', 'greenlit', 'green'],
}

/** The first word of those a sentence of the plot may hold. */
export const OF_PLOTS =
  'die replace leave depart award arrest apologize ill married'.split(' ')

/** Words that tell of somebody as news. */
export const NEWS_WORD =
  /\b(join(s|ed|ing)?|adds|added|announc\w+|reveal\w*|confirm\w*|new|newly)\b/

/** A new season or video is no news of a person. */
export const NOT_NEWS =
  /\bnew (season|anime|series|film|movie|project|trailer|teaser|video|visual)\b/g

/** Capitalized without being a name: openers, months, words of headings. */
export const COMMON = new Set([
  ...list(`
  a an the this that these those it its in on at of for to from by with and or
  but as is are was be been he she they his her their there here now then so if
  when while where who what which how after before since until during following
  meanwhile however additionally also furthermore moreover prior likewise
  separately elsewhere subsequently lastly finally notably accordingly both each all every one two three four no
  not other another more most some many such same first second third fourth
  final next new newly upcoming earlier later previously currently originally
  alongside together according despite although instead only just even still
  again next last over under about into out up we you your our i
  fans viewers readers audiences production story plot background details
  premise series anime manga novel film movie season episode episodes work
  project studio staff cast crew character characters voice director music
  theme song songs opening ending trailer teaser video visual poster premiere
  release broadcast streaming announcement announced revealed confirmed
  joining based set directed written produced animated known returning
  takes joins source native title role art sound chief assistant animation
  action composition script screenplay direct directs directed directing
  directors writes wrote writing writer writers composes composed composing
  composer composers sing sings sang sung singing singer singers perform
  performs performed performing performer voices voiced voicing play plays
  played playing star stars starred starring design designs designed designing
  designer illustrates illustrated illustrator late
  actor actors actress author authors creator artist producer performance
  adapted adaptation originally gets includes featuring features presents
  special key main lead group official website studio company magazine volume
  volumes chapter chapters ova ona pv cd dvd blu ray internet global worldwide
  western european american british korean chinese french german spanish hero
  heroine event events additional further finally today soon recently several
  few through throughout across within without among between beyond against
  along inside outside behind beside besides because since whether once unlike
  like thanks elsewhere eventually ultimately told people
  january february march april may june july august september october november
  december monday tuesday wednesday thursday friday saturday sunday winter
  spring summer fall tv japan japanese english
`),
  ...EVENT_GROUPS.flat(),
])
