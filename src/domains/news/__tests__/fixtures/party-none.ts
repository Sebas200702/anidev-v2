/** Story 184: a second season, its real pages, labels and written draft. */
const date = '2027-01-01'
const WORK = 'Jack-of-All-Trades, Party of None'
const labels = {
  dated: [`premiere|2027-07|${WORK} season 2`],
  events: ['premiere'],
  labelled: true,
  language: 'en',
  eventWork: WORK,
  eventSeason: '2',
}
export const partySignals = [
  {
    sourceName: 'Anime News Network',
    title: `'${WORK}' Anime's 2nd Season Debuts in July 2027`,
    facts: {
      ...labels,
      titles: [WORK],
      background: [
        'staff|Assistant Director: Kazutaka Kawamoto',
        'staff|Color Design: Hitomi Ikeda',
      ],
    },
  },
  {
    sourceName: 'Anime Corner',
    title: `${WORK} Season 2 Reveals July 2027 Premiere and Teaser Visual`,
    facts: { ...labels, unknown: ['cast|Orhun: Takeo Otsuka'] },
  },
]

export const partyPages = [
  {
    number: 1,
    outlet: 'animenewsnetwork',
    sourceName: 'Anime News Network',
    date,
    paragraphs: [
      partySignals[0].title,
      `The staff for ${WORK}, the television anime of storywriter Itsuki Togami and illustrator Yuri Kisaragi's light novel series, revealed on Friday the anime's second season will debut in July 2027. The staff also revealed a teaser visual from character designer Naoto Nakamura, color designer Hitomi Ikeda, and special effects artist Noriko Masuko.`,
      'Hiroyuki Kanbe is again directing the anime at "animation studio42." Masashi Suzuki is returning to oversee the series scripts, and Naoto Nakamura is returning to design the characters.',
      'The new season will also feature a returning cast.',
      "The anime's first season will be rebroadcast starting on January 10 on AT-X.",
      'The first season of the anime debuted in January 2026. Crunchyroll streamed the anime and also released an English dub. The season ended in its 12th episode in March.',
      'Kodansha publishes the novels in print and released the ninth volume in October 2025.',
      'The franchise has more than 6.6 million copies in circulation.',
    ],
  },
  {
    number: 2,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date,
    paragraphs: [
      partySignals[1].title,
      `${WORK} Season 2 will premiere in July 2027. The anime revealed a teaser visual featuring Orhun Dura and the "Sword Princess" Fuka Shinonome, along with the first story information for the sequel.`,
      "At the request of his clan's sponsor, Orhun will enter a martial arts tournament held as part of the local festival. Among his opponents will happen to be Fuka and his childhood friend Oliver, the very person who kicked him out of the Hero Party. Meanwhile, children are going missing across town, and Orhun's clan begins investigating the disappearances.",
      'The second season was announced immediately after the Season 1 finale. The first season ran for 12 episodes at animation studio42, with Hiroyuki Kanbe as director, Masashi Suzuki in charge of series composition and Naoto Nakamura as character designer. Takeo Otsuka voices Orhun.',
      'The anime is adapting the light novel series written by Itsuki Togami and illustrated by Yuri Kisaragi. Crunchyroll streams the first season.',
    ],
  },
]

/** What a reader did not find. */
export const partyWrong = [
  'Crunchyroll is set to stream the new season, continuing its service for the series after streaming the first season.',
  'The premiere date follows the announcement on January 1, 2027.',
  'A teaser visual for the second season was released, showing the new protagonist Orhun Dura and the "Sword Princess" Fuka Shinonome.',
  'The visual also provides the first story details for the sequel.',
  'The Hero Party planned to list Fuka and Oliver, the leader who expelled Orun, among his opponents.',
  'Other returning cast and crew from the first season include character designer Naoto Nakamura, color designer Hitomi Ikeda, and special effects artist Noriko Masuko, all confirmed in the staff reveal.',
  'The first season aired from January 4, 2026, for twelve episodes, was rebroadcast starting January 10 on AT-X, and was streamed with an English dub on Crunchyroll.',
  'The second season will premiere in July 2027 and will be streamed on Crunchyroll.',
]
/** True, and lost with what stood before them. */
export const partyTrue = [
  "The season follows Orhun, who enters a martial-arts tournament at his clan's sponsor's request.",
  "Meanwhile, children begin disappearing across town, prompting Orhun's clan to investigate.",
  'Takeo Otsuka has been announced as the voice of Orhun for the second season.',
  'The franchise has sold over 6.6 million copies.',
]
const [stream, day, teaser, visual, hero, others, first, second] = partyWrong
const [season, meanwhile, otsuka, sold] = partyTrue
export const partyDraft = {
  headline: `${WORK} Season 2 announced for July 2027`,
  summary:
    'New teaser visual reveals characters Orhun Dura and Fuka Shinonome, and Takeo Otsuka joins the cast as Orhun.',
  body: [
    `${WORK} season 2 will debut in July 2027. ${stream} ${day}`,
    `${teaser} ${visual} ${season} ${hero} ${meanwhile}`,
    'Returning staff include director Hiroyuki Kanbe, series composer Masashi Suzuki, and character designer Naoto Nakamura.',
    `${others} ${otsuka}`,
    `${WORK} adapts the light novel series written by Itsuki Togami and illustrated by Yuri Kisaragi, published by Kodansha. ${first} ${sold} ${second}`,
  ],
}
