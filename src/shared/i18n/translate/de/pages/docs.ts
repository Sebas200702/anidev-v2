/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_DE: Record<string, string> = {
  'API documentation - AniDev': 'API-Dokumentation - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'Öffentliche Nur-Lese-JSON-API des AniDev-Katalogs: Endpunkte, Parameter, Live-Beispielantworten und eine Konsole zum Ausprobieren.',
  Developers: 'Entwickler',
  'A public API for the catalog.': 'Eine öffentliche API für den Katalog.',
  'No key. No account.': 'Kein Schlüssel. Kein Konto.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'Nur-Lese-JSON über HTTPS. Jeder Endpunkt unten zeigt seine echten Parameter, eine Live-Antwort und eine Konsole zum Ausprobieren.',
  '{count} endpoints · Last updated {date}':
    '{count} Endpunkte · Zuletzt aktualisiert {date}',
  '{count} endpoint': '{count} Endpunkt',
  '{count} endpoints': '{count} Endpunkte',
  Conventions: 'Konventionen',
  'Base URL': 'Basis-URL',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Öffentlich und nur lesend. Kein Schlüssel, kein Konto. Wie besehen, ohne Verfügbarkeitsgarantie; cache, was du abrufst, und bleib innerhalb des Ratenlimits.',
  'Rate limits': 'Ratenlimits',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'Limits gelten pro IP in Ein-Minuten-Fenstern. Wird eines überschritten, kommt `429` mit einem `Retry-After`-Header.',
  'General API': 'Allgemeine API',
  '60 requests': '60 Anfragen',
  'Manga page images': 'Manga-Seitenbilder',
  '600 requests': '600 Anfragen',
  'Optimized images (/media)': 'Optimierte Bilder (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 Cache-Fehltreffer; Treffer sind auf 3000 begrenzt',
  Caching: 'Caching',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'Katalogantworten, die nicht vom Anfragenden abhängen, sind `Cache-Control: public`. Beachte den Header, statt ständig abzufragen. Fehlerantworten werden nie gecacht.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Listen und Suche: Browser behalten sie 1 Minute, das CDN bis zu 5.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Details per ID: Browser behalten sie 5 Minuten, das CDN bis zu 1 Stunde.',
  'Never cached.': 'Nie gecacht.',
  'Response envelope': 'Antwort-Hülle',
  'Envelope example': 'Beispiel der Hülle',
  'The payload, or null when the request failed.':
    'Die Nutzdaten oder null, wenn die Anfrage fehlschlug.',
  'The HTTP status, repeated in the body.':
    'Der HTTP-Status, im Body wiederholt.',
  'Human-readable message (failures only).':
    'Lesbare Meldung (nur bei Fehlern).',
  'Stable error code you can branch on (failures only).':
    'Stabiler Fehlercode zum Verzweigen (nur bei Fehlern).',
  'Pagination (page, total, hasNext) or extra details.':
    'Paginierung (page, total, hasNext) oder Zusatzangaben.',
  Errors: 'Fehler',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Bei einem Fehler bleibt die Hülle: `data` ist `null`, und `error` sowie `code` nennen den Grund.',
  'Common error codes': 'Häufige Fehlercodes',
  Status: 'Status',
  Meaning: 'Bedeutung',
  'A parameter is missing or invalid.':
    'Ein Parameter fehlt oder ist ungültig.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'Ressource nicht vorhanden; jede Art hat ihren eigenen *_NOT_FOUND-Code.',
  'Too many requests; wait for Retry-After seconds.':
    'Zu viele Anfragen; warte die in Retry-After genannten Sekunden.',
  'The database failed. Retry later.':
    'Die Datenbank ist ausgefallen. Versuche es später.',
  'An upstream service failed or timed out.':
    'Ein vorgelagerter Dienst ist ausgefallen oder hat das Zeitlimit überschritten.',
  'Component showcase': 'Komponentenschau',
  'Design system': 'Designsystem',
  Endpoints: 'Endpunkte',
  'API reference (menu)': 'API-Referenz (Menü)',
  'API reference': 'API-Referenz',
  Health: 'Status',
  'cache {profile}': 'Cache {profile}',
  Parameters: 'Parameter',
  'Parameters of {path}': 'Parameter von {path}',
  'Code samples': 'Codebeispiele',
  'Code sample language': 'Sprache des Codebeispiels',
  Request: 'Anfrage',
  'Example response': 'Beispielantwort',
  'Example response of {path}': 'Beispielantwort von {path}',
  Response: 'Antwort',
  'live example, trimmed': 'Live-Beispiel, gekürzt',
  'static example': 'statisches Beispiel',
  'Try it': 'Ausprobieren',
  'No parameters.': 'Keine Parameter.',
  In: 'In',
  Description: 'Beschreibung',
  required: 'erforderlich',
  '{min} to {max}': '{min} bis {max}',
  '{min} to {max} chars': '{min} bis {max} Zeichen',
  'min {value}': 'min. {value}',
  'max {value}': 'max. {value}',
  'min {value} chars': 'min. {value} Zeichen',
  'max {value} chars': 'max. {value} Zeichen',
  'default ({value})': 'Standard ({value})',
  unset: 'nicht gesetzt',
  'This endpoint takes no parameters.': 'Dieser Endpunkt hat keine Parameter.',
  'Send request': 'Anfrage senden',
  'Sending...': 'Wird gesendet...',
  'Copy as curl': 'Als curl kopieren',
  'Fill in {names} first.': 'Fülle zuerst {names} aus.',
  'No response': 'Keine Antwort',
  'Response body': 'Antwort-Body',
  'Could not copy': 'Kopieren fehlgeschlagen',
  'Rate limited. Try again in {seconds}s.':
    'Ratenlimit erreicht. Versuche es in {seconds} s erneut.',
  'Rate limited. Wait a moment and try again.':
    'Ratenlimit erreicht. Warte kurz und versuche es erneut.',
  'Network error: the request did not reach the server.':
    'Netzwerkfehler: Die Anfrage hat den Server nicht erreicht.',
}
