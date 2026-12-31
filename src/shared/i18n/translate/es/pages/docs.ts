/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_ES: Record<string, string> = {
  'API documentation - AniDev': 'Documentación de la API - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'API JSON pública y de solo lectura del catálogo de AniDev: endpoints, parámetros, respuestas de ejemplo en vivo y una consola para probarlos.',
  Developers: 'Desarrolladores',
  'A public API for the catalog.': 'Una API pública del catálogo.',
  'No key. No account.': 'Sin clave. Sin cuenta.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'JSON de solo lectura sobre HTTPS. Cada endpoint muestra sus parámetros reales, una respuesta en vivo y una consola para probarlo.',
  '{count} endpoints · Last updated {date}':
    '{count} endpoints · Última actualización: {date}',
  '{count} endpoint': '{count} endpoint',
  '{count} endpoints': '{count} endpoints',
  Conventions: 'Convenciones',
  'Base URL': 'URL base',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Pública y de solo lectura. Sin clave ni cuenta. Se ofrece tal cual, sin garantía de disponibilidad; guarda en caché lo que consultes y respeta el límite de solicitudes.',
  'Rate limits': 'Límites de solicitudes',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'Los límites se aplican por IP en ventanas de un minuto. Si los superas, la respuesta es `429` con un encabezado `Retry-After`.',
  'General API': 'API general',
  '60 requests': '60 solicitudes',
  'Manga page images': 'Imágenes de páginas de manga',
  '600 requests': '600 solicitudes',
  'Optimized images (/media)': 'Imágenes optimizadas (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 fallos de caché; los aciertos tienen un tope de 3000',
  Caching: 'Caché',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'Las respuestas del catálogo que no dependen de quién consulta son `Cache-Control: public`. Respeta el encabezado en lugar de consultar repetidamente. Las respuestas de error nunca se guardan en caché.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Listas y búsqueda: los navegadores las guardan 1 minuto; el CDN, hasta 5.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Detalles por id: los navegadores los guardan 5 minutos; el CDN, hasta 1 hora.',
  'Never cached.': 'Nunca se guarda en caché.',
  'Response envelope': 'Estructura de la respuesta',
  'Envelope example': 'Ejemplo de la estructura',
  'The payload, or null when the request failed.':
    'El contenido, o null cuando la solicitud falló.',
  'The HTTP status, repeated in the body.':
    'El estado HTTP, repetido en el cuerpo.',
  'Human-readable message (failures only).':
    'Mensaje legible para personas (solo en fallos).',
  'Stable error code you can branch on (failures only).':
    'Código de error estable que puedes usar en tu lógica (solo en fallos).',
  'Pagination (page, total, hasNext) or extra details.':
    'Paginación (page, total, hasNext) o detalles adicionales.',
  Errors: 'Errores',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Un fallo mantiene la estructura: `data` es `null` y `error` junto con `code` explican por qué.',
  'Common error codes': 'Códigos de error comunes',
  Status: 'Estado',
  Meaning: 'Significado',
  'A parameter is missing or invalid.': 'Falta un parámetro o no es válido.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'El recurso no existe; cada tipo tiene su propio código *_NOT_FOUND.',
  'Too many requests; wait for Retry-After seconds.':
    'Demasiadas solicitudes; espera los segundos que indica Retry-After.',
  'The database failed. Retry later.':
    'Falló la base de datos. Inténtalo más tarde.',
  'An upstream service failed or timed out.':
    'Un servicio externo falló o tardó demasiado.',
  'Component showcase': 'Catálogo de componentes',
  'Design system': 'Sistema de diseño',
  Endpoints: 'Endpoints',
  'API reference (menu)': 'Referencia de la API (menú)',
  'API reference': 'Referencia de la API',
  Health: 'Estado',
  'cache {profile}': 'caché {profile}',
  Parameters: 'Parámetros',
  'Parameters of {path}': 'Parámetros de {path}',
  'Code samples': 'Ejemplos de código',
  'Code sample language': 'Lenguaje del ejemplo de código',
  Request: 'Solicitud',
  'Example response': 'Respuesta de ejemplo',
  'Example response of {path}': 'Respuesta de ejemplo de {path}',
  Response: 'Respuesta',
  'live example, trimmed': 'ejemplo en vivo, recortado',
  'static example': 'ejemplo estático',
  'Try it': 'Pruébalo',
  'No parameters.': 'Sin parámetros.',
  In: 'En',
  Description: 'Descripción',
  required: 'obligatorio',
  '{min} to {max}': '{min} a {max}',
  '{min} to {max} chars': '{min} a {max} caracteres',
  'min {value}': 'mín. {value}',
  'max {value}': 'máx. {value}',
  'min {value} chars': 'mín. {value} caracteres',
  'max {value} chars': 'máx. {value} caracteres',
  'default ({value})': 'predeterminado ({value})',
  unset: 'sin definir',
  'This endpoint takes no parameters.': 'Este endpoint no recibe parámetros.',
  'Send request': 'Enviar solicitud',
  'Sending...': 'Enviando...',
  'Copy as curl': 'Copiar como curl',
  'Fill in {names} first.': 'Primero completa {names}.',
  'No response': 'Sin respuesta',
  'Response body': 'Cuerpo de la respuesta',
  'Could not copy': 'No se pudo copiar',
  'Rate limited. Try again in {seconds}s.':
    'Límite de solicitudes alcanzado. Inténtalo de nuevo en {seconds} s.',
  'Rate limited. Wait a moment and try again.':
    'Límite de solicitudes alcanzado. Espera un momento e inténtalo de nuevo.',
  'Network error: the request did not reach the server.':
    'Error de red: la solicitud no llegó al servidor.',
}
