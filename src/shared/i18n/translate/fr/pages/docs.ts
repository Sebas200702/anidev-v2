/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_FR: Record<string, string> = {
  'API documentation - AniDev': 'Documentation de l’API - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'API JSON publique en lecture seule du catalogue AniDev : endpoints, paramètres, exemples de réponses en direct et une console pour les essayer.',
  Developers: 'Développeurs',
  'A public API for the catalog.': 'Une API publique pour le catalogue.',
  'No key. No account.': 'Sans clé. Sans compte.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'Du JSON en lecture seule via HTTPS. Chaque endpoint ci-dessous montre ses vrais paramètres, une réponse en direct et une console pour l’essayer.',
  '{count} endpoints · Last updated {date}':
    '{count} endpoints · Dernière mise à jour : {date}',
  '{count} endpoint': '{count} endpoint',
  '{count} endpoints': '{count} endpoints',
  Conventions: 'Conventions',
  'Base URL': 'URL de base',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Publique et en lecture seule. Sans clé, sans compte. Fournie en l’état, sans garantie de disponibilité ; mettez en cache ce que vous récupérez et respectez la limite de débit.',
  'Rate limits': 'Limites de débit',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'Les limites s’appliquent par IP sur des fenêtres d’une minute. Au-delà, la réponse est `429` avec un en-tête `Retry-After`.',
  'General API': 'API générale',
  '60 requests': '60 requêtes',
  'Manga page images': 'Images des pages de manga',
  '600 requests': '600 requêtes',
  'Optimized images (/media)': 'Images optimisées (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 défauts de cache ; les succès sont plafonnés à 3000',
  Caching: 'Mise en cache',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'Les réponses du catalogue qui ne dépendent pas de l’appelant sont `Cache-Control: public`. Respectez l’en-tête au lieu d’interroger en boucle. Les réponses d’erreur ne sont jamais mises en cache.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Listes et recherche : les navigateurs les gardent 1 minute, le CDN jusqu’à 5.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Détails par identifiant : les navigateurs les gardent 5 minutes, le CDN jusqu’à 1 heure.',
  'Never cached.': 'Jamais mis en cache.',
  'Response envelope': 'Enveloppe de réponse',
  'Envelope example': 'Exemple d’enveloppe',
  'The payload, or null when the request failed.':
    'Le contenu, ou null en cas d’échec de la requête.',
  'The HTTP status, repeated in the body.':
    'Le statut HTTP, répété dans le corps.',
  'Human-readable message (failures only).':
    'Message lisible (échecs uniquement).',
  'Stable error code you can branch on (failures only).':
    'Code d’erreur stable sur lequel baser votre logique (échecs uniquement).',
  'Pagination (page, total, hasNext) or extra details.':
    'Pagination (page, total, hasNext) ou détails supplémentaires.',
  Errors: 'Erreurs',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Un échec conserve l’enveloppe : `data` vaut `null`, et `error` et `code` en donnent la raison.',
  'Common error codes': 'Codes d’erreur courants',
  Status: 'Statut',
  Meaning: 'Signification',
  'A parameter is missing or invalid.':
    'Un paramètre est manquant ou non valide.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'Ressource inexistante ; chaque type a son propre code *_NOT_FOUND.',
  'Too many requests; wait for Retry-After seconds.':
    'Trop de requêtes ; attendez le nombre de secondes indiqué par Retry-After.',
  'The database failed. Retry later.':
    'La base de données a échoué. Réessayez plus tard.',
  'An upstream service failed or timed out.':
    'Un service en amont a échoué ou a dépassé le délai.',
  'Component showcase': 'Vitrine des composants',
  'Design system': 'Système de design',
  Endpoints: 'Endpoints',
  'API reference (menu)': 'Référence de l’API (menu)',
  'API reference': 'Référence de l’API',
  Health: 'Santé',
  'cache {profile}': 'cache {profile}',
  Parameters: 'Paramètres',
  'Parameters of {path}': 'Paramètres de {path}',
  'Code samples': 'Exemples de code',
  'Code sample language': 'Langage de l’exemple de code',
  Request: 'Requête',
  'Example response': 'Exemple de réponse',
  'Example response of {path}': 'Exemple de réponse de {path}',
  Response: 'Réponse',
  'live example, trimmed': 'exemple en direct, abrégé',
  'static example': 'exemple statique',
  'Try it': 'Essayer',
  'No parameters.': 'Aucun paramètre.',
  In: 'Dans',
  Description: 'Description',
  required: 'obligatoire',
  '{min} to {max}': '{min} à {max}',
  '{min} to {max} chars': '{min} à {max} caractères',
  'min {value}': 'min. {value}',
  'max {value}': 'max. {value}',
  'min {value} chars': 'min. {value} caractères',
  'max {value} chars': 'max. {value} caractères',
  'default ({value})': 'par défaut ({value})',
  unset: 'non défini',
  'This endpoint takes no parameters.':
    'Cet endpoint n’accepte aucun paramètre.',
  'Send request': 'Envoyer la requête',
  'Sending...': 'Envoi...',
  'Copy as curl': 'Copier en curl',
  'Fill in {names} first.': 'Remplissez d’abord {names}.',
  'No response': 'Aucune réponse',
  'Response body': 'Corps de la réponse',
  'Could not copy': 'Impossible de copier',
  'Rate limited. Try again in {seconds}s.':
    'Limite de débit atteinte. Réessayez dans {seconds} s.',
  'Rate limited. Wait a moment and try again.':
    'Limite de débit atteinte. Patientez un instant et réessayez.',
  'Network error: the request did not reach the server.':
    'Erreur réseau : la requête n’a pas atteint le serveur.',
}
