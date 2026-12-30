/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_FR: Record<string, string> = {
  'Terms of use - AniDev': 'Conditions d’utilisation - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'Les conditions d’utilisation d’AniDev : comptes, contenu de tiers, disponibilité et responsabilité.',
  'Terms of use': 'Conditions d’utilisation',
  'The ground rules for using AniDev.':
    'Les règles de base pour utiliser AniDev.',
  'At a glance': 'En un coup d’œil',
  'Free, as is': 'Gratuit, en l’état',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'AniDev est un catalogue et un lecteur gratuits d’anime, de mangas et de musique, proposés en l’état.',
  'Use it in good faith': 'Utilisez-le de bonne foi',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'Ne le cassez pas, ne le surchargez pas et n’en extrayez pas les données au-delà de l’[API](/docs) documentée et de ses limites de débit.',
  'Accounts are personal': 'Les comptes sont personnels',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'Le compte est facultatif. Protégez votre mot de passe et gardez un contenu respectueux ; vous pouvez demander sa suppression à tout moment.',
  'Content is third-party': 'Le contenu appartient à des tiers',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'AniDev n’héberge pas de vidéo. Les épisodes et les données du catalogue appartiennent à leurs fournisseurs et propriétaires.',
  'No warranties': 'Aucune garantie',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Fait par des bénévoles, il peut être lent ou hors ligne, et les auteurs ne sont pas responsables, dans les limites permises par la loi.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'Le code est public et régi par la licence de son dépôt, et non par ces conditions.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'En utilisant AniDev, vous acceptez ces conditions. Si vous ne les acceptez pas, veuillez ne pas utiliser le site. AniDev est un catalogue et un lecteur gratuits d’anime, de mangas et de musique, proposés en l’état.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Utilisez-le pour vous-même et de bonne foi : ne cassez pas le site, ne le surchargez pas, n’en extrayez pas les données au-delà de l’[API](/docs) documentée et de ses [limites de débit](/docs#rate-limits), ne cherchez pas de failles sans autorisation et ne l’utilisez pas pour nuire à autrui.',
  Accounts: 'Comptes',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'Le compte est facultatif et personnel. Fournissez des informations exactes et protégez votre mot de passe ; vous êtes responsable de ce qui se passe sur votre compte.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Vos images et noms de profil doivent rester légaux et respectueux. Nous pouvons retirer du contenu ou fermer un compte qui abuse du service ou d’autres personnes.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Vous pouvez demander la suppression de votre compte à tout moment en écrivant à l’adresse indiquée sur la [page de contact](/contact). Consultez la [politique de confidentialité](/privacy) pour savoir ce qui est supprimé.',
  'Third-party content': 'Contenu de tiers',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'AniDev n’héberge pas de fichiers vidéo. Les épisodes et les médias des génériques proviennent de fournisseurs tiers et ne sont pas stockés par AniDev. Les données et les illustrations du catalogue viennent de MyAnimeList, AniList, TheTVDB, fanart.tv et AnimeThemes, et appartiennent à leurs propriétaires respectifs.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'Nous ne contrôlons pas ces fournisseurs ; nous ne pouvons donc pas promettre qu’un épisode, une source, un sous-titre ou un doublage soit disponible, exact ou légal dans votre pays. Vérifiez ce que vous avez le droit de regarder là où vous vivez.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Si vous détenez des droits sur un élément vers lequel AniDev renvoie et souhaitez son retrait, écrivez à ${MAIL} en indiquant la page et ce que vous voulez faire retirer.`,
  'Availability and liability': 'Disponibilité et responsabilité',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'AniDev est fait par des bénévoles et fourni sans aucune garantie. Il peut être lent, changer ou être mis hors ligne sans préavis. Dans les limites permises par la loi, les auteurs ne sont pas responsables des pertes liées à l’utilisation du site ou à la confiance accordée à ses données.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `Le code source est public sur [GitHub](${REPO_URL}) et régi par la licence de ce dépôt, et non par ces conditions. Signalez les problèmes dans le [suivi des tickets](${ISSUES_URL}).`,
  Changes: 'Modifications',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Nous pouvons mettre à jour ces conditions. La date en haut de page indique la dernière version ; utiliser le site après une modification vaut acceptation. Pour toute question, consultez la [page de contact](/contact).',
}
