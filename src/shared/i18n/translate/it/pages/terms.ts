/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_IT: Record<string, string> = {
  'Terms of use - AniDev': 'Termini di utilizzo - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'I termini per usare AniDev: account, contenuti di terzi, disponibilità e responsabilità.',
  'Terms of use': 'Termini di utilizzo',
  'The ground rules for using AniDev.': 'Le regole di base per usare AniDev.',
  'At a glance': 'A colpo d’occhio',
  'Free, as is': 'Gratis, così com’è',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'AniDev è un catalogo e player gratuito di anime, manga e musica, offerto così com’è.',
  'Use it in good faith': 'Usalo in buona fede',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'Non romperlo, non sovraccaricarlo e non estrarne dati oltre l’[API](/docs) documentata e i suoi limiti di richieste.',
  'Accounts are personal': 'Gli account sono personali',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'L’account è facoltativo. Proteggi la password e mantieni contenuti rispettosi; puoi chiederne l’eliminazione in qualsiasi momento.',
  'Content is third-party': 'I contenuti sono di terzi',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'AniDev non ospita video. Gli episodi e i dati del catalogo appartengono ai rispettivi fornitori e proprietari.',
  'No warranties': 'Nessuna garanzia',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Fatto da volontari, può essere lento o andare offline, e gli autori non sono responsabili nei limiti consentiti dalla legge.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'Il codice è pubblico ed è regolato dalla licenza del suo repository, non da questi termini.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'Usando AniDev accetti questi termini. Se non li accetti, non usare il sito. AniDev è un catalogo e player gratuito di anime, manga e musica, offerto così com’è.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Usalo per te e in buona fede: non rompere il sito, non sovraccaricarlo, non estrarne dati oltre l’[API](/docs) documentata e i suoi [limiti di richieste](/docs#rate-limits), non cercare vulnerabilità senza chiedere e non usarlo per danneggiare altri.',
  Accounts: 'Account',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'L’account è facoltativo e personale. Fornisci dati corretti e proteggi la password; sei responsabile di ciò che accade con il tuo account.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Le immagini e i nomi del profilo devono essere legali e rispettosi. Possiamo rimuovere contenuti o chiudere un account che abusa del servizio o di altre persone.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Puoi chiedere di eliminare il tuo account in qualsiasi momento scrivendo all’indirizzo nella [pagina contatti](/contact). Nell’[informativa sulla privacy](/privacy) trovi cosa viene rimosso.',
  'Third-party content': 'Contenuti di terzi',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'AniDev non ospita file video. Episodi e file delle sigle arrivano da fornitori terzi e non sono conservati da AniDev. Dati del catalogo e illustrazioni provengono da MyAnimeList, AniList, TheTVDB, fanart.tv e AnimeThemes e appartengono ai rispettivi proprietari.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'Non controlliamo questi fornitori, quindi non possiamo promettere che un episodio, una fonte, un sottotitolo o un doppiaggio sia disponibile, accurato o legale nel tuo Paese. Verifica cosa puoi guardare dove vivi.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Se detieni i diritti su qualcosa collegato da AniDev e vuoi che venga rimosso, scrivi a ${MAIL} indicando la pagina e cosa vuoi rimuovere.`,
  'Availability and liability': 'Disponibilità e responsabilità',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'AniDev è fatto da volontari e fornito senza garanzie di alcun tipo. Può essere lento, cambiare o andare offline senza preavviso. Nei limiti consentiti dalla legge, gli autori non sono responsabili di perdite derivanti dall’uso del sito o dall’affidamento sui suoi dati.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `Il codice sorgente è pubblico su [GitHub](${REPO_URL}) ed è regolato dalla licenza di quel repository, non da questi termini. Segnala i problemi nell’[issue tracker](${ISSUES_URL}).`,
  Changes: 'Modifiche',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Potremmo aggiornare questi termini. La data in alto indica l’ultima versione; usare il sito dopo una modifica significa accettarla. Per domande usa la [pagina contatti](/contact).',
}
