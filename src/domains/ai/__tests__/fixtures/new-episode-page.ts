/**
 * A real page that announces one episode and tells of another that aired, and
 * the claim lines real models answered with.
 */
export const HEAD =
  "Monogatari Off & Monster Season Anime Gets New 'Yoimonogatari' Episode"

export const episodePage = {
  number: 1,
  outlet: 'ann',
  sourceName: 'Anime News Network',
  date: '2026-12-31',
  paragraphs: [
    HEAD,
    'Aniplex announced on Thursday that the MONOGATARI Series: OFF & MONSTER Season anime will get another new episode titled "Yoimonogatari: Mayoi Snail." The company streamed a teaser trailer:',
    'The "Wazamonogatari: Karen Ogre" special episode aired on Thursday at 9:00 p.m. JST on Tokyo MX, BS11, Gunma TV, and Tochigi TV. The special stars Eri Kitamura as Karen Araragi.',
    'Franchise veteran Akiyuki Simbo again served as chief director and Midori Yoshizawa directed the new episode at SHAFT. Fuyashi Tou returned to oversee the series scripts with Simbo, and Akio Watanabe was also back as character designer and chief animation director.',
    'Mulasaki Ima performs the episode\'s theme song "Shelter." Kitamura performs the opening theme song "Honey Mastered" as her character Karen.',
    "The anime began streaming exclusively on the ABEMA service in Japan in July 2024. The anime's 14th episode streamed in October 2024. Crunchyroll streamed the anime as it was released in Japan.",
  ],
}

/** The kind with an underscore. */
export const RUN_A = [
  String.raw`new|new_episode|Yoimonogatari: Mayoi Snail|about=Monogatari Off & Monster Season|S1P2|"Aniplex announced on Thursday that the MONOGATARI Series: OFF & MONSTER Season anime will get another new episode titled \"Yoimonogatari: Mayoi Snail.\""`,
]
/** Place and quote among the extras. */
export const RUN_B = [
  String.raw`new|new-episode|Yoimonogatari: Mayoi Snail|about=Monogatari Off & Monster Season;place=S1P2;quote="will get another new episode titled \"Yoimonogatari: Mayoi Snail\""`,
  'new|staff|Akio Watanabe|about=Yoimonogatari: Mayoi Snail;role=character designer;role=chief animation director;place=S1P4;quote="Akio Watanabe was also back as character designer and chief animation director"',
]
