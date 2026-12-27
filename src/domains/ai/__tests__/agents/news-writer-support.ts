/** The facts and two real answers of the live trial of 2026-12-26. */
export const input = {
  storyType: 'announcement' as const,
  language: 'es' as const,
  facts: [
    {
      id: 'f1',
      text: 'Firefly Wedding (Hotaru no Yomeiri) gets a second season',
    },
    {
      id: 'f2',
      text: 'Announced after episode 12, the last of season 1',
    },
    { id: 'f3', text: 'Premieres in 2027 on Fuji TV, no month given' },
    { id: 'f4', text: 'Director Takahiro Kamei returns' },
    {
      id: 'f5',
      text: 'Cast: Lynn as Satoko Kirigaya and Kouki Uchiyama as Shinpei Gotou',
    },
  ],
  catalog: [
    {
      id: 'c1',
      text: 'Season 1 aired 2026-10-09 to December 25, 2026, 12 episodes, David Production',
    },
    {
      id: 'c2',
      text: 'Manga by Oreco Tachibana, finished January 2026, 13 volumes',
    },
  ],
  sources: ['Anime News Network'],
}

export const spanishTrial = {
  headline: 'Firefly Wedding confirma segunda temporada para 2027',
  standfirst: 'La serie regresa a Fuji TV.',
  body: [
    {
      subheading: null,
      text: 'Después del episodio 12, el último de la primera temporada, se anunció oficialmente que "Firefly Wedding" (Hotaru no Yomeiri) tendrá una segunda temporada. La nueva entrega se estrenará en 2027 en Fuji TV, aunque aún no se ha revelado el mes de lanzamiento. El director Takahiro Kamei regresa al proyecto, manteniendo la continuidad creativa. En el elenco principal continúan Lynn, quien interpreta a Satoko Kirigaya, y Kouki Uchiyama, quien da vida a Shinpei Gotou.',
      factIds: ['f1', 'f2', 'f3', 'f4', 'f5'],
    },
    {
      subheading: null,
      text: 'La primera temporada, producida por David Production, se emitió del 9 de octubre al 25 de diciembre de 2026 y constó de 12 episodios. La serie se basa en el manga de Oreco Tachibana, concluido en enero de 2026 tras 13 volúmenes.',
      factIds: ['c1', 'c2'],
    },
  ],
}

export const englishTrial = {
  headline: 'Firefly Wedding Secures a Second Season for 2027',
  standfirst: 'The series returns to Fuji TV.',
  body: [
    {
      subheading: null,
      text: 'The anime Firefly Wedding (Hotaru no Yomeiri) has officially received a second season. The announcement came immediately after the airing of episode 12, the finale of season one. The new season is set to premiere in 2027 on Fuji TV, though a specific month has not been disclosed. Returning director Takahiro Kamei will once again helm the series. The main cast will reprise their roles, with Lynn returning as Satoko Kirigaya and Kouki Uchiyama as Shinpei Gotou.',
      factIds: ['f1', 'f2', 'f3', 'f4', 'f5'],
    },
    {
      subheading: null,
      text: 'Season one was produced by David Production and ran from October 9 to December 25, 2026, spanning twelve episodes. The series is based on the manga by Oreco Tachibana, which concluded in January 2026 after thirteen volumes. Fans can look forward to the continuation of the story later next year.',
      factIds: ['c1', 'c2'],
    },
  ],
}
