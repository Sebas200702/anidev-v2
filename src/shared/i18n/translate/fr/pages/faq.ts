/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_FR: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Questions fréquentes - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Réponses sur les comptes, la lecture, les sources, le contenu pour adultes et vos données sur AniDev.',
  'Frequently asked questions': 'Questions fréquentes',
  'Quick answers about accounts, playback and your data.':
    'Réponses rapides sur les comptes, la lecture et vos données.',
  'Question topics': 'Thèmes des questions',
  question: 'question',
  'Still stuck?': 'Toujours bloqué ?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Si la réponse n’est pas ici, écrivez-nous ou ouvrez un ticket. Indiquez la page où vous étiez et ce que vous attendiez.',
  'Contact us': 'Nous contacter',
  'Using AniDev': 'Utiliser AniDev',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'Non. Vous pouvez parcourir le catalogue et regarder sans compte, et le lecteur garde votre position dans votre propre navigateur. Un compte ajoute des listes, des playlists, des salles AniParty et une progression qui vous suit d’un appareil à l’autre. Vous pouvez vous inscrire avec une adresse e-mail et un mot de passe ou avec Google.',
  'Does it cost anything?': 'Est-ce payant ?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'Non. AniDev est gratuit et n’affiche aucune publicité. C’est un projet open source : le code est public sur [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    'Puis-je transférer ma liste depuis MyAnimeList ou AniList ?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Oui, si vous avez un compte. L’importation lit une liste **publique** MyAnimeList ou AniList à partir du nom d’utilisateur et ajoute les anime correspondants à votre liste (jusqu’aux 5000 entrées les plus récemment mises à jour). Réimporter est sans risque : les entrées sont mises à jour au lieu d’être dupliquées, et vos favoris ne sont jamais modifiés. Une liste privée ne peut pas être importée.',
  'What is AniParty?': 'Qu’est-ce qu’AniParty ?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'Les salles AniParty permettent aux utilisateurs connectés de regarder ensemble : la lecture et la file restent synchronisées pour toutes les personnes de la salle. Voyez [À propos](/about) pour un aperçu. Une salle peut être publique, sur invitation (avec un code) ou protégée par un mot de passe.',
  'Playback and sources': 'Lecture et sources',
  'Why does an episode not play?': 'Pourquoi un épisode ne se lit-il pas ?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDev n’héberge pas de vidéo. Les épisodes proviennent de fournisseurs tiers, et un fournisseur peut être lent, modifier ses fichiers ou tomber hors ligne. Le lecteur essaie les autres sources disponibles quand l’une échoue et mémorise les sources défaillantes pour tout le monde. Si un épisode ne se lit toujours pas, réessayez plus tard ou [signalez-le](/contact).',
  'Are subtitles and dubs available?':
    'Y a-t-il des sous-titres et des doublages ?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Quand une source les propose. Chaque source est indiquée comme sous-titrée ou doublée, et les langues de sous-titres et d’audio disponibles dépendent du fournisseur ; elles varient donc d’un anime et d’un épisode à l’autre.',
  'Does AniDev store my playback position?':
    'AniDev enregistre-t-il ma position de lecture ?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Oui. Sans compte, elle reste dans votre navigateur (stockage local). Avec un compte, elle est aussi enregistrée dans notre base de données pour que vous puissiez reprendre sur un autre appareil.',
  'Content and data': 'Contenu et données',
  'Where does the catalog data come from?':
    'D’où viennent les données du catalogue ?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'De MyAnimeList et d’AniList, avec des illustrations de TheTVDB et fanart.tv. Voyez [À propos](/about) pour les détails.',
  'Is adult content shown?': 'Le contenu pour adultes est-il affiché ?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'Les titres classés pour adultes sont masqués par défaut dans l’exploration et les résultats de recherche.',
  'What does AniDev store about me?':
    'Qu’est-ce qu’AniDev enregistre sur moi ?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Seulement ce que les fonctionnalités que vous utilisez nécessitent : votre compte et votre profil, vos listes et votre progression, vos recherches récentes et l’avatar ou la bannière que vous envoyez. La [page de confidentialité](/privacy) détaille tout.',
  'How do I delete my account or my data?':
    'Comment supprimer mon compte ou mes données ?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Écrivez à ${MAIL} depuis l’adresse de votre compte et nous le supprimerons. Votre historique de recherche est limité à vos 50 recherches les plus récentes.`,
  'Getting help': 'Obtenir de l’aide',
  'How do I report a bug or suggest something?':
    'Comment signaler un bug ou faire une suggestion ?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Ouvrez un ticket sur [GitHub](${ISSUES_URL}) ou écrivez à ${MAIL}. Indiquez la page où vous étiez et ce que vous attendiez ; des captures d’écran aident.`,
  'Is there an API?': 'Existe-t-il une API ?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Oui, une API JSON publique en lecture seule pour le catalogue. Consultez la [documentation](/docs).',
}
