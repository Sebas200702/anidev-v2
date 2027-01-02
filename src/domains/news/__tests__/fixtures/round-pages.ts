/** The source pages of the first production round, as the composer read them. */
const ann = { outlet: 'animenewsnetwork', sourceName: 'Anime News Network' }
const corner = { outlet: 'animecorner', sourceName: 'Anime Corner' }
const date = '2027-01-01'

/** Story 203: a season with a date that gives no year. */
export const campPage = {
  ...ann,
  number: 1,
  date,
  paragraphs: [
    "Laid-Back Camp Season 4's Updated Visual Unveils April 1 Debut",
    "The official website for the television anime of Afro's Laid-Back Camp manga updated the main visual for the anime's fourth season on Friday. The visual announces that the season will premiere on Tokyo MX, AT-X, BS11, and other channels on April 1.",
    'The returning cast members include:',
    'Yumiri Hanamori as Nadeshiko Kagamihara',
    'Nao Tōyama as Rin Shima',
    'Shin Tosaka returns from the third season to direct the new season at FuRyu Pictures, replacing 8-Bit from the previous season. Pierre Sugiura (also known as Masafumi Sugiura) is again in charge of series scripts. Ryūta Ura is the new character designer, replacing Hisanori Hashimoto from last season. Akiyuki Tateyama returns as the composer, and Takeshi Takadera returns as the sound director.',
    'Prop Design: Masateru Inada',
    'Color Key Artist: Nanako Okazaki',
    'Art Director: Masatoshi Muto',
    "Yurukyan△ Season 3, the third anime season based on Afro's Yurucamp (Yurukyan△, Laid-Back Camp Δ) manga, premiered in April 2024. Crunchyroll streamed the anime as it aired and also streamed an English dub.",
    "The anime's first season premiered in January 2018, and Crunchyroll streamed the 12-episode series as it aired. Crunchyroll also streamed an English dub of the first season. The second season of the anime premiered in January 2021.",
    'An anime film based on the manga opened in July 2022, and Crunchyroll began streaming the film in November 2022.',
    'A live-action television series adaptation of the original manga premiered in January 2019.',
    "Afro launched the manga in Houbunsha's Manga Time Kirara Forward magazine in 2015, and moved it to Houbunsha's Comic Fuz manga website in 2019. Yen Press began releasing the manga in English in March 2018.",
  ],
}

/** Story 199: the second cour of a third season, told by two outlets. */
export const courPages = [
  {
    ...ann,
    number: 1,
    date,
    paragraphs: [
      "Mushoku Tensei: Jobless Reincarnation Season 3 Anime's Part 2 Airs in July 2027",
      "The staff for Mushoku Tensei: Jobless Reincarnation III, the third season of the Mushoku Tensei: Jobless Reincarnation anime, revealed on Friday the season's second cours (quarter of a year) will debut in July 2027. The staff also revealed a teaser visual featuring Orsted.",
      'The third season debuted on Tokyo MX and BS11 on July 5. Crunchyroll streamed the anime as it aired, and it is also streaming an English dub.',
      'The new season covers the "Eris Training Arc" storyline, which started in the 13th volume of the original novel series. The "Chaos Breaker" arc started with the eighth episode on August 16.',
      "The season's new cast members include:",
      'Ai Kakuma as Eris Boreas Greyrat',
      'Haruka Tomatsu as Nina Farion',
      'Tetsu Inada as Gal Farion',
      "Seven Seas Entertainment licensed both Rifujin na Magonote's original main light novel series and Yuka Fujikawa's manga adaptation.",
      'The first part of the novels\' first anime adaptation debuted in January 2021, and the second part debuted in October 2021, after a delay from that July. Funimation streamed the season. Crunchyroll and Hulu are now streaming the anime, including the unaired side-story original video anime (OVA) episode "Eris the Goblin Slayer."',
      'The second season aired for two cours (two quarters of a year). The first half premiered on Tokyo MX in July 2023 before airing on other networks, and the second half debuted in April 2024. Crunchyroll streamed the season as it aired.',
    ],
  },
  {
    ...corner,
    number: 2,
    date,
    paragraphs: [
      'Mushoku Tensei Season 3 Cour 2 Reveals July 2027 Premiere and Orsted Teaser Visual',
      "Mushoku Tensei: Jobless Reincarnation Season 3 Cour 2 will premiere in July 2027, with the anime revealing a new teaser visual featuring the Dragon God Orsted on New Year's Day. An exact premiere date has not been announced yet.",
      'The second cour was announced in September following Episode 14, which concluded the first part of Season 3. At the time, the anime confirmed a 2027 return. Crunchyroll is streaming the first cour.',
      "Toward the end of the first cour, Rudeus met an older version of himself who had traveled back in time to warn him about the fate of his family. After reading his future self's diary, Rudeus decided to take on Orsted to protect them. The second cour will cover their fight.",
      'Following Episode 13, the anime also released the full text of the diary from Volume 15 of the light novel.',
      'Studio Bind is animating Mushoku Tensei: Jobless Reincarnation, with Ryosuke Shibuya directing Season 3. Yumi Uchiyama voices Rudeus, while Tomokazu Sugita voices his inner thoughts and the older Rudeus.',
      'The anime is adapting the light novel series written by Rifujin na Magonote and illustrated by Shirotaka. Seven Seas Entertainment publishes the novels in English.',
    ],
  },
]

/** Story 206: an article with nothing wrong in it. */
export const idolPage = {
  ...corner,
  number: 1,
  date,
  paragraphs: [
    "Everyone's Darling Has a Secret Reveals New Visual, Second Ending Theme Song",
    'Everyone\'s Darling Has a Secret anime revealed a new visual featuring the in-story idol unit Indigo Impulse on stage. A 90-second preview of the ending theme song "promise" performed by the unit was also released. The anime is set to premiere in April 2027.',
    'Indigo Impulse consists of Rei Kuromiya (voiced by Hikaru Tono), Sakura Akai (voiced by Iori Noguchi), and Sora Konno (voiced by Ami Maeshima). The unit also performs the previously announced ending theme song "Naritai Watashi."',
    'Studio Gekko is animating the series with Hikaru Sato as director. Fumihiko Shimo is in charge of the series composition, Kibidango 14-go is the character designer, and Satoru Kosaki and MONACA are composing the music. Reiji Kawashima voices the main character Hizashi Hiruno.',
    'The anime is based on the manga written and illustrated by Kashiko Amane. Yen Press is licensing the manga in English. The story follows Hizashi Hiruno, who ends up taking remedial classes after making a mistake on his answer sheet. Joining him is his crush, Rei Kuromiya, who secretly works as an idol.',
  ],
}
