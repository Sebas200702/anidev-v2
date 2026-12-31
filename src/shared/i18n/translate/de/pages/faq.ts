/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_DE: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Häufige Fragen - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Antworten zu Konten, Wiedergabe, Quellen, Erwachseneninhalten und deinen Daten auf AniDev.',
  'Frequently asked questions': 'Häufige Fragen',
  'Quick answers about accounts, playback and your data.':
    'Schnelle Antworten zu Konten, Wiedergabe und deinen Daten.',
  'Question topics': 'Fragenthemen',
  question: 'Frage',
  'Still stuck?': 'Immer noch ratlos?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Wenn die Antwort hier fehlt, schreib uns oder öffne ein Issue. Nenne die Seite und was du erwartet hast.',
  'Contact us': 'Kontaktiere uns',
  'Using AniDev': 'AniDev nutzen',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'Nein. Du kannst den Katalog durchstöbern und ohne Konto schauen, und der Player merkt sich deine Position in deinem Browser. Ein Konto bringt Listen, Playlists, AniParty-Räume und Fortschritt auf all deinen Geräten. Registrieren kannst du dich mit E-Mail und Passwort oder mit Google.',
  'Does it cost anything?': 'Kostet es etwas?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'Nein. AniDev ist kostenlos und zeigt keine Werbung. Es ist ein Open-Source-Projekt: Der Code ist öffentlich auf [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    'Kann ich meine Liste von MyAnimeList oder AniList übernehmen?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Ja, mit einem Konto. Der Import liest eine **öffentliche** MyAnimeList- oder AniList-Liste per Benutzername und fügt die passenden Anime deiner Liste hinzu (bis zu den 5000 zuletzt aktualisierten Einträgen). Erneutes Importieren ist unbedenklich: Einträge werden aktualisiert statt verdoppelt, und deine Favoriten bleiben unangetastet. Eine private Liste kann nicht importiert werden.',
  'What is AniParty?': 'Was ist AniParty?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'In AniParty-Räumen schauen angemeldete Nutzer gemeinsam: Wiedergabe und Warteschlange bleiben für alle im Raum synchron. Einen Eindruck gibt [Über uns](/about). Ein Raum kann öffentlich, nur auf Einladung (per Code) oder durch ein Passwort geschützt sein.',
  'Playback and sources': 'Wiedergabe und Quellen',
  'Why does an episode not play?': 'Warum läuft eine Episode nicht?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDev hostet keine Videos. Episoden kommen von Drittanbietern, und ein Anbieter kann langsam sein, seine Dateien ändern oder ausfallen. Fällt eine Quelle aus, probiert der Player die anderen und merkt sich fehlerhafte Quellen für alle. Läuft eine Episode trotzdem nicht, versuche es später erneut oder [melde es](/contact).',
  'Are subtitles and dubs available?': 'Gibt es Untertitel und Synchro?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Wenn eine Quelle sie bietet. Jede Quelle ist als untertitelt oder synchronisiert markiert, und die verfügbaren Untertitel- und Audiosprachen hängen vom Anbieter ab, unterscheiden sich also je nach Anime und Episode.',
  'Does AniDev store my playback position?':
    'Speichert AniDev meine Wiedergabeposition?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Ja. Ohne Konto bleibt sie in deinem Browser (lokaler Speicher). Mit Konto wird sie auch in unserer Datenbank gespeichert, damit du auf einem anderen Gerät weitermachen kannst.',
  'Content and data': 'Inhalte und Daten',
  'Where does the catalog data come from?': 'Woher stammen die Katalogdaten?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'Von MyAnimeList und AniList, mit Bildern von TheTVDB und fanart.tv. Details unter [Über uns](/about).',
  'Is adult content shown?': 'Werden Inhalte für Erwachsene angezeigt?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'Titel für Erwachsene sind beim Stöbern und in Suchergebnissen standardmäßig ausgeblendet.',
  'What does AniDev store about me?': 'Was speichert AniDev über mich?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Nur was die genutzten Funktionen brauchen: Konto und Profil, Listen und Fortschritt, deine letzten Suchanfragen und hochgeladene Avatare oder Banner. Die [Datenschutzseite](/privacy) führt alles auf.',
  'How do I delete my account or my data?':
    'Wie lösche ich mein Konto oder meine Daten?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Schreib von der Adresse deines Kontos an ${MAIL}, und wir entfernen es. Dein Suchverlauf ist auf deine 50 neuesten Suchanfragen begrenzt.`,
  'Getting help': 'Hilfe bekommen',
  'How do I report a bug or suggest something?':
    'Wie melde ich einen Fehler oder mache einen Vorschlag?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Öffne ein Issue auf [GitHub](${ISSUES_URL}) oder schreib an ${MAIL}. Nenne die Seite und was du erwartet hast; Screenshots helfen.`,
  'Is there an API?': 'Gibt es eine API?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Ja, eine öffentliche Nur-Lese-JSON-API für den Katalog. Siehe die [Doku](/docs).',
}
