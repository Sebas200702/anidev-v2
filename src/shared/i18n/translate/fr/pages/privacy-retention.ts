/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_FR: Record<string, string> = {
  'Keeping and deleting data': 'Conservation et suppression des données',
  'How long data is kept and how to remove it':
    'Combien de temps les données sont conservées et comment les supprimer',
  'How long': 'Durée',
  'How to remove it': 'Comment les supprimer',
  'Account data': 'Données du compte',
  'While your account exists.': 'Tant que votre compte existe.',
  [`Write to ${MAIL} from the address of the account.`]: `Écrivez à ${MAIL} depuis l’adresse du compte.`,
  'Recent searches': 'Recherches récentes',
  'Only your 50 latest are kept.': 'Seules vos 50 dernières sont conservées.',
  'Removed with your account.': 'Supprimées avec votre compte.',
  'Your IP address for rate limits':
    'Votre adresse IP pour les limites de débit',
  'About a minute, in the cache.': 'Environ une minute, dans le cache.',
  'Nothing to do; it is only used to apply rate limits.':
    'Rien à faire ; elle sert uniquement à appliquer les limites de débit.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Empreintes de la recherche par image (si vous laissez la contribution activée)',
  'Kept in the search index once verified; discarded if rejected.':
    'Conservées dans l’index de recherche une fois vérifiées ; supprimées en cas de rejet.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Désactivez « Aider à améliorer la recherche par image » dans Paramètres → Confidentialité.',
  'Player settings, queue, positions and cookies in your browser':
    'Paramètres du lecteur, file, positions et cookies dans votre navigateur',
  'Until you clear them.': 'Jusqu’à ce que vous les effaciez.',
  'Clear the site data in your browser settings.':
    'Effacez les données du site dans les paramètres de votre navigateur.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `Les données du compte restent tant que le compte existe. Pour supprimer votre compte ou certaines de ses données, écrivez à ${MAIL} depuis l’adresse du compte. La suppression d’un compte retire aussi son profil, ses listes, sa progression, ses playlists et son historique de recherche.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Pour supprimer les données conservées dans votre navigateur (paramètres du lecteur, file, positions locales, cookies), effacez les données du site dans les paramètres du navigateur.',
  'Your choices': 'Vos choix',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Vous pouvez utiliser AniDev sans compte, bloquer les cookies (vous ne pourrez pas vous connecter) et demander par e-mail une copie, la rectification ou la suppression de vos données. Les champs de préférences de votre profil sont facultatifs.',
  'Changes and contact': 'Modifications et contact',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Lorsque cette politique change, la date en haut de page change aussi. Pour toute question à son sujet, consultez la [page de contact](/contact) ou écrivez à ${MAIL}.`,
}
