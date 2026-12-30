/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_IT: Record<string, string> = {
  'Keeping and deleting data': 'Conservazione ed eliminazione dei dati',
  'How long data is kept and how to remove it':
    'Per quanto tempo si conservano i dati e come rimuoverli',
  'How long': 'Durata',
  'How to remove it': 'Come rimuoverli',
  'Account data': 'Dati dell’account',
  'While your account exists.': 'Finché esiste il tuo account.',
  [`Write to ${MAIL} from the address of the account.`]: `Scrivi a ${MAIL} dall’indirizzo dell’account.`,
  'Recent searches': 'Ricerche recenti',
  'Only your 50 latest are kept.': 'Si conservano solo le ultime 50.',
  'Removed with your account.': 'Rimosse insieme all’account.',
  'Your IP address for rate limits':
    'Il tuo indirizzo IP per i limiti di richieste',
  'About a minute, in the cache.': 'Circa un minuto, nella cache.',
  'Nothing to do; it is only used to apply rate limits.':
    'Niente da fare; serve solo ad applicare i limiti di richieste.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Impronte per la ricerca per immagine (se lasci attivo il contributo)',
  'Kept in the search index once verified; discarded if rejected.':
    'Restano nell’indice di ricerca dopo la verifica; scartate se rifiutate.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Disattiva «Aiuta a migliorare la ricerca per immagine» in Impostazioni → Privacy.',
  'Player settings, queue, positions and cookies in your browser':
    'Impostazioni del player, coda, posizioni e cookie nel tuo browser',
  'Until you clear them.': 'Finché non li cancelli.',
  'Clear the site data in your browser settings.':
    'Cancella i dati del sito nelle impostazioni del browser.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `I dati dell’account restano finché l’account esiste. Per eliminare l’account o parte dei suoi dati, scrivi a ${MAIL} dall’indirizzo dell’account. Eliminando un account si rimuovono anche profilo, liste, progressi, playlist e cronologia delle ricerche.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Per rimuovere i dati conservati nel browser (impostazioni del player, coda, posizioni locali, cookie), cancella i dati del sito nelle impostazioni del browser.',
  'Your choices': 'Le tue scelte',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Puoi usare AniDev senza account, bloccare i cookie (non potrai accedere) e chiedere via email una copia, la rettifica o la cancellazione dei tuoi dati. I campi delle preferenze del profilo sono facoltativi.',
  'Changes and contact': 'Modifiche e contatti',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Quando questa informativa cambia, cambia anche la data in alto. Per domande al riguardo usa la [pagina contatti](/contact) o scrivi a ${MAIL}.`,
}
