/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_IT: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Domande frequenti - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Risposte su account, riproduzione, fonti, contenuti per adulti e i tuoi dati su AniDev.',
  'Frequently asked questions': 'Domande frequenti',
  'Quick answers about accounts, playback and your data.':
    'Risposte rapide su account, riproduzione e i tuoi dati.',
  'Question topics': 'Argomenti delle domande',
  question: 'domanda',
  'Still stuck?': 'Ancora bloccato?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Se la risposta non c’è, scrivici o apri una issue. Indica in quale pagina eri e cosa ti aspettavi.',
  'Contact us': 'Contattaci',
  'Using AniDev': 'Usare AniDev',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'No. Puoi esplorare il catalogo e guardare senza, e il player conserva la tua posizione nel tuo browser. Un account aggiunge liste, playlist, stanze AniParty e progressi che ti seguono tra i dispositivi. Puoi registrarti con email e password o con Google.',
  'Does it cost anything?': 'Costa qualcosa?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'No. AniDev è gratis e non mostra pubblicità. È un progetto open source: il codice è pubblico su [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    'Posso trasferire la mia lista da MyAnimeList o AniList?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Sì, se hai un account. L’importazione legge una lista **pubblica** di MyAnimeList o AniList tramite nome utente e aggiunge alla tua lista gli anime corrispondenti (fino alle 5000 voci aggiornate più di recente). Reimportare è sicuro: aggiorna le voci invece di duplicarle e i tuoi preferiti non vengono mai toccati. Una lista privata non si può importare.',
  'What is AniParty?': 'Cos’è AniParty?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'Le stanze AniParty permettono agli utenti con accesso di guardare insieme: riproduzione e coda restano sincronizzate per tutti nella stanza. Dai un’occhiata a [Informazioni](/about). Una stanza può essere pubblica, solo su invito (tramite codice) o protetta da password.',
  'Playback and sources': 'Riproduzione e fonti',
  'Why does an episode not play?': 'Perché un episodio non parte?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDev non ospita video. Gli episodi arrivano da fornitori terzi, e un fornitore può essere lento, cambiare i file o andare offline. Il player prova le altre fonti disponibili quando una fallisce e ricorda per tutti le fonti che non funzionano. Se un episodio non parte ancora, riprova più tardi o [segnalalo](/contact).',
  'Are subtitles and dubs available?': 'Ci sono sottotitoli e doppiaggi?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Quando una fonte li offre. Ogni fonte è indicata come sottotitolata o doppiata, e le lingue di sottotitoli e audio disponibili dipendono dal fornitore, quindi variano da un anime e un episodio all’altro.',
  'Does AniDev store my playback position?':
    'AniDev salva la mia posizione di riproduzione?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Sì. Senza account resta nel tuo browser (archiviazione locale). Con un account viene salvata anche nel nostro database, così puoi riprendere su un altro dispositivo.',
  'Content and data': 'Contenuti e dati',
  'Where does the catalog data come from?':
    'Da dove arrivano i dati del catalogo?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'Da MyAnimeList e AniList, con illustrazioni di TheTVDB e fanart.tv. I dettagli sono in [Informazioni](/about).',
  'Is adult content shown?': 'Vengono mostrati contenuti per adulti?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'I titoli per adulti sono nascosti per impostazione predefinita dall’esplorazione e dai risultati di ricerca.',
  'What does AniDev store about me?': 'Cosa conserva AniDev su di me?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Solo ciò che serve alle funzioni che usi: account e profilo, liste e progressi, ricerche recenti ed eventuali avatar o banner caricati. La [pagina Privacy](/privacy) elenca tutto.',
  'How do I delete my account or my data?':
    'Come elimino il mio account o i miei dati?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Scrivi a ${MAIL} dall’indirizzo del tuo account e lo rimuoveremo. La cronologia delle ricerche è limitata alle 50 più recenti.`,
  'Getting help': 'Ottenere aiuto',
  'How do I report a bug or suggest something?':
    'Come segnalo un bug o propongo qualcosa?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Apri una issue su [GitHub](${ISSUES_URL}) o scrivi a ${MAIL}. Indica in quale pagina eri e cosa ti aspettavi; gli screenshot aiutano.`,
  'Is there an API?': 'Esiste un’API?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Sì, un’API JSON pubblica in sola lettura per il catalogo. Vedi la [documentazione](/docs).',
}
