/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_DE: Record<string, string> = {
  'Keeping and deleting data': 'Speichern und Löschen von Daten',
  'How long data is kept and how to remove it':
    'Wie lange Daten gespeichert werden und wie du sie entfernst',
  'How long': 'Wie lange',
  'How to remove it': 'So entfernst du sie',
  'Account data': 'Kontodaten',
  'While your account exists.': 'Solange dein Konto besteht.',
  [`Write to ${MAIL} from the address of the account.`]: `Schreib von der Adresse des Kontos an ${MAIL}.`,
  'Recent searches': 'Letzte Suchanfragen',
  'Only your 50 latest are kept.': 'Nur deine 50 neuesten werden behalten.',
  'Removed with your account.': 'Werden mit deinem Konto entfernt.',
  'Your IP address for rate limits': 'Deine IP-Adresse für Ratenlimits',
  'About a minute, in the cache.': 'Etwa eine Minute, im Cache.',
  'Nothing to do; it is only used to apply rate limits.':
    'Nichts zu tun; sie dient nur den Ratenlimits.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Fingerabdrücke der Bildsuche (wenn du das Mitwirken aktiviert lässt)',
  'Kept in the search index once verified; discarded if rejected.':
    'Nach Prüfung im Suchindex gespeichert; bei Ablehnung verworfen.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Schalte „Bildsuche verbessern helfen“ unter Einstellungen → Datenschutz aus.',
  'Player settings, queue, positions and cookies in your browser':
    'Player-Einstellungen, Warteschlange, Positionen und Cookies in deinem Browser',
  'Until you clear them.': 'Bis du sie löschst.',
  'Clear the site data in your browser settings.':
    'Lösche die Websitedaten in den Browsereinstellungen.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `Kontodaten bleiben, solange dein Konto besteht. Um dein Konto oder Daten daraus zu löschen, schreib von der Adresse des Kontos an ${MAIL}. Beim Löschen eines Kontos werden auch Profil, Listen, Fortschritt, Playlists und Suchverlauf entfernt.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Um im Browser gespeicherte Daten (Player-Einstellungen, Warteschlange, lokale Positionen, Cookies) zu entfernen, lösche die Websitedaten in den Browsereinstellungen.',
  'Your choices': 'Deine Wahlmöglichkeiten',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Du kannst AniDev ohne Konto nutzen, Cookies blockieren (dann kannst du dich nicht anmelden) und per E-Mail eine Kopie, Berichtigung oder Löschung deiner Daten verlangen. Die Präferenzfelder im Profil sind freiwillig.',
  'Changes and contact': 'Änderungen und Kontakt',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Ändert sich diese Erklärung, ändert sich auch das Datum oben. Fragen dazu gehen über die [Kontaktseite](/contact) oder an ${MAIL}.`,
}
