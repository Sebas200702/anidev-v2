/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_DE: Record<string, string> = {
  'Terms of use - AniDev': 'Nutzungsbedingungen - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'Die Bedingungen für die Nutzung von AniDev: Konten, Inhalte Dritter, Verfügbarkeit und Haftung.',
  'Terms of use': 'Nutzungsbedingungen',
  'The ground rules for using AniDev.':
    'Die Grundregeln für die Nutzung von AniDev.',
  'At a glance': 'Auf einen Blick',
  'Free, as is': 'Kostenlos, wie besehen',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'AniDev ist ein kostenloser Katalog und Player für Anime, Manga und Musik, angeboten wie besehen.',
  'Use it in good faith': 'Nutze es nach Treu und Glauben',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'Mach es nicht kaputt, überlaste es nicht und scrape es nicht über die dokumentierte [API](/docs) und ihre Ratenlimits hinaus.',
  'Accounts are personal': 'Konten sind persönlich',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'Ein Konto ist freiwillig. Schütze dein Passwort und halte deine Inhalte respektvoll; du kannst jederzeit die Löschung verlangen.',
  'Content is third-party': 'Inhalte stammen von Dritten',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'AniDev hostet keine Videos. Episoden und Katalogdaten gehören ihren Anbietern und Inhabern.',
  'No warranties': 'Keine Gewährleistung',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Von Freiwilligen gemacht, kann es langsam oder offline sein, und die Autoren haften nicht, soweit gesetzlich zulässig.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'Der Code ist öffentlich und unterliegt der Lizenz in seinem Repository, nicht diesen Bedingungen.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'Mit der Nutzung von AniDev stimmst du diesen Bedingungen zu. Wenn du nicht zustimmst, nutze die Website bitte nicht. AniDev ist ein kostenloser Katalog und Player für Anime, Manga und Musik, angeboten wie besehen.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Nutze es für dich und nach Treu und Glauben: Mach die Website nicht kaputt, überlaste sie nicht, scrape sie nicht über die dokumentierte [API](/docs) und ihre [Ratenlimits](/docs#rate-limits) hinaus, suche nicht ungefragt nach Schwachstellen und schade niemandem damit.',
  Accounts: 'Konten',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'Ein Konto ist freiwillig und persönlich. Mach korrekte Angaben und schütze dein Passwort; du bist verantwortlich für alles, was unter deinem Konto geschieht.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Deine Profilbilder und Namen müssen rechtmäßig und respektvoll sein. Wir können Inhalte entfernen oder ein Konto schließen, das den Dienst oder andere missbraucht.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Du kannst jederzeit die Löschung deines Kontos verlangen, indem du an die Adresse auf der [Kontaktseite](/contact) schreibst. Was entfernt wird, steht in der [Datenschutzerklärung](/privacy).',
  'Third-party content': 'Inhalte Dritter',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'AniDev hostet keine Videodateien. Episoden und Titelsong-Medien kommen von Drittanbietern und werden von AniDev nicht gespeichert. Katalogdaten und Bilder stammen von MyAnimeList, AniList, TheTVDB, fanart.tv und AnimeThemes und gehören ihren jeweiligen Inhabern.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'Wir kontrollieren diese Anbieter nicht und können daher nicht zusichern, dass eine Episode, Quelle, ein Untertitel oder eine Synchro verfügbar, korrekt oder in deinem Land rechtmäßig ist. Prüfe, was du an deinem Wohnort ansehen darfst.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Wenn du Rechte an etwas hast, das von AniDev verlinkt wird, und es entfernt haben willst, schreib an ${MAIL} mit der Seite und dem zu entfernenden Inhalt.`,
  'Availability and liability': 'Verfügbarkeit und Haftung',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'AniDev wird von Freiwilligen gemacht und ohne jede Gewährleistung bereitgestellt. Es kann ohne Ankündigung langsam sein, sich ändern oder offline gehen. Soweit gesetzlich zulässig, haften die Autoren nicht für Schäden aus der Nutzung der Website oder dem Vertrauen auf ihre Daten.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `Der Quellcode ist öffentlich auf [GitHub](${REPO_URL}) und unterliegt der Lizenz in diesem Repository, nicht diesen Bedingungen. Melde Probleme im [Issue-Tracker](${ISSUES_URL}).`,
  Changes: 'Änderungen',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Wir können diese Bedingungen aktualisieren. Das Datum oben zeigt die neueste Fassung; die Nutzung nach einer Änderung gilt als Zustimmung. Fragen gehen über die [Kontaktseite](/contact).',
}
