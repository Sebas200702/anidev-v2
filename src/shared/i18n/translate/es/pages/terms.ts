/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_ES: Record<string, string> = {
  'Terms of use - AniDev': 'Términos de uso - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'Los términos para usar AniDev: cuentas, contenido de terceros, disponibilidad y responsabilidad.',
  'Terms of use': 'Términos de uso',
  'The ground rules for using AniDev.': 'Las reglas básicas para usar AniDev.',
  'At a glance': 'De un vistazo',
  'Free, as is': 'Gratis, tal cual',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'AniDev es un catálogo y reproductor gratuito de anime, manga y música, ofrecido tal cual.',
  'Use it in good faith': 'Úsalo de buena fe',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'No lo dañes, no lo sobrecargues ni extraigas sus datos más allá de la [API](/docs) documentada y sus límites de solicitudes.',
  'Accounts are personal': 'Las cuentas son personales',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'La cuenta es opcional. Protege tu contraseña y mantén tu contenido respetuoso; puedes pedir que se elimine tu cuenta en cualquier momento.',
  'Content is third-party': 'El contenido es de terceros',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'AniDev no aloja video. Los episodios y los datos del catálogo pertenecen a sus proveedores y propietarios.',
  'No warranties': 'Sin garantías',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Lo hacen voluntarios, puede estar lento o fuera de línea, y los autores no son responsables en la medida que la ley lo permita.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'El código es público y se rige por la licencia de su repositorio, no por estos términos.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'Al usar AniDev aceptas estos términos. Si no estás de acuerdo, no uses el sitio. AniDev es un catálogo y reproductor gratuito de anime, manga y música, ofrecido tal cual.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Úsalo para ti y de buena fe: no dañes el sitio, no lo sobrecargues, no extraigas sus datos más allá de la [API](/docs) documentada y sus [límites de solicitudes](/docs#rate-limits), no busques vulnerabilidades sin pedir permiso ni lo uses para perjudicar a otras personas.',
  Accounts: 'Cuentas',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'La cuenta es opcional y personal. Proporciona datos correctos y protege tu contraseña; eres responsable de lo que ocurra en tu cuenta.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Tus imágenes y nombres de perfil deben ser legales y respetuosos. Podemos eliminar contenido o cerrar una cuenta que abuse del servicio o de otras personas.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Puedes pedir que se elimine tu cuenta en cualquier momento escribiendo a la dirección de la [página de contacto](/contact). Consulta la [política de privacidad](/privacy) para saber qué se elimina.',
  'Third-party content': 'Contenido de terceros',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'AniDev no aloja archivos de video. Los episodios y los openings y endings vienen de proveedores externos y AniDev no los almacena. Los datos e ilustraciones del catálogo vienen de MyAnimeList, AniList, TheTVDB, fanart.tv y AnimeThemes, y pertenecen a sus respectivos propietarios.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'No controlamos a esos proveedores, así que no podemos prometer que un episodio, fuente, subtítulo o doblaje esté disponible, sea correcto o sea legal en tu país. Comprueba qué tienes permitido ver donde vives.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Si tienes derechos sobre algo enlazado desde AniDev y quieres que se retire, escribe a ${MAIL} indicando la página y lo que quieres que se retire.`,
  'Availability and liability': 'Disponibilidad y responsabilidad',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'AniDev lo hacen voluntarios y se ofrece sin garantías de ningún tipo. Puede estar lento, cambiar o quedar fuera de línea sin previo aviso. En la medida que la ley lo permita, los autores no son responsables de las pérdidas derivadas de usar el sitio o de confiar en sus datos.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `El código fuente es público en [GitHub](${REPO_URL}) y se rige por la licencia de ese repositorio, no por estos términos. Reporta problemas en el [gestor de issues](${ISSUES_URL}).`,
  Changes: 'Cambios',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Podemos actualizar estos términos. La fecha de arriba indica la versión más reciente; usar el sitio después de un cambio significa que lo aceptas. Si tienes preguntas, consulta la [página de contacto](/contact).',
}
