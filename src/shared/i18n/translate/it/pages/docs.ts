/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_IT: Record<string, string> = {
  'API documentation - AniDev': 'Documentazione API - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'API JSON pubblica in sola lettura del catalogo AniDev: endpoint, parametri, risposte di esempio dal vivo e una console per provarli.',
  Developers: 'Sviluppatori',
  'A public API for the catalog.': 'Un’API pubblica per il catalogo.',
  'No key. No account.': 'Senza chiave. Senza account.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'JSON in sola lettura via HTTPS. Ogni endpoint qui sotto mostra i parametri reali, una risposta dal vivo e una console per provarlo.',
  '{count} endpoints · Last updated {date}':
    '{count} endpoint · Ultimo aggiornamento: {date}',
  '{count} endpoint': '{count} endpoint',
  '{count} endpoints': '{count} endpoint',
  Conventions: 'Convenzioni',
  'Base URL': 'URL di base',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Pubblica e in sola lettura. Senza chiave né account. Fornita così com’è, senza garanzia di disponibilità; metti in cache ciò che scarichi e rispetta il limite di richieste.',
  'Rate limits': 'Limiti di richieste',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'I limiti si applicano per IP in finestre di un minuto. Superandoli la risposta è `429` con un header `Retry-After`.',
  'General API': 'API generale',
  '60 requests': '60 richieste',
  'Manga page images': 'Immagini delle pagine manga',
  '600 requests': '600 richieste',
  'Optimized images (/media)': 'Immagini ottimizzate (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 cache miss; gli hit sono limitati a 3000',
  Caching: 'Cache',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'Le risposte del catalogo che non dipendono da chi chiede sono `Cache-Control: public`. Rispetta l’header invece di interrogare di continuo. Le risposte di errore non vengono mai messe in cache.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Liste e ricerca: i browser le tengono 1 minuto, la CDN fino a 5.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Dettagli per id: i browser li tengono 5 minuti, la CDN fino a 1 ora.',
  'Never cached.': 'Mai in cache.',
  'Response envelope': 'Struttura della risposta',
  'Envelope example': 'Esempio di struttura',
  'The payload, or null when the request failed.':
    'Il contenuto, o null quando la richiesta è fallita.',
  'The HTTP status, repeated in the body.':
    'Lo stato HTTP, ripetuto nel corpo.',
  'Human-readable message (failures only).':
    'Messaggio leggibile (solo errori).',
  'Stable error code you can branch on (failures only).':
    'Codice di errore stabile su cui basare la logica (solo errori).',
  'Pagination (page, total, hasNext) or extra details.':
    'Paginazione (page, total, hasNext) o dettagli extra.',
  Errors: 'Errori',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Un errore mantiene la struttura: `data` è `null` e `error` e `code` dicono perché.',
  'Common error codes': 'Codici di errore comuni',
  Status: 'Stato',
  Meaning: 'Significato',
  'A parameter is missing or invalid.': 'Un parametro manca o non è valido.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'Risorsa inesistente; ogni tipo ha il proprio codice *_NOT_FOUND.',
  'Too many requests; wait for Retry-After seconds.':
    'Troppe richieste; attendi i secondi indicati da Retry-After.',
  'The database failed. Retry later.':
    'Il database ha avuto un errore. Riprova più tardi.',
  'An upstream service failed or timed out.':
    'Un servizio a monte ha fallito o è andato in timeout.',
  'Component showcase': 'Vetrina dei componenti',
  'Design system': 'Design system',
  Endpoints: 'Endpoint',
  'API reference (menu)': 'Riferimento API (menu)',
  'API reference': 'Riferimento API',
  Health: 'Stato del servizio',
  'cache {profile}': 'cache {profile}',
  Parameters: 'Parametri',
  'Parameters of {path}': 'Parametri di {path}',
  'Code samples': 'Esempi di codice',
  'Code sample language': 'Linguaggio dell’esempio di codice',
  Request: 'Richiesta',
  'Example response': 'Risposta di esempio',
  'Example response of {path}': 'Risposta di esempio di {path}',
  Response: 'Risposta',
  'live example, trimmed': 'esempio dal vivo, abbreviato',
  'static example': 'esempio statico',
  'Try it': 'Prova',
  'No parameters.': 'Nessun parametro.',
  In: 'In',
  Description: 'Descrizione',
  required: 'obbligatorio',
  '{min} to {max}': 'da {min} a {max}',
  '{min} to {max} chars': 'da {min} a {max} caratteri',
  'min {value}': 'min. {value}',
  'max {value}': 'max. {value}',
  'min {value} chars': 'min. {value} caratteri',
  'max {value} chars': 'max. {value} caratteri',
  'default ({value})': 'predefinito ({value})',
  unset: 'non impostato',
  'This endpoint takes no parameters.':
    'Questo endpoint non accetta parametri.',
  'Send request': 'Invia richiesta',
  'Sending...': 'Invio...',
  'Copy as curl': 'Copia come curl',
  'Fill in {names} first.': 'Compila prima {names}.',
  'No response': 'Nessuna risposta',
  'Response body': 'Corpo della risposta',
  'Could not copy': 'Impossibile copiare',
  'Rate limited. Try again in {seconds}s.':
    'Limite di richieste raggiunto. Riprova tra {seconds} s.',
  'Rate limited. Wait a moment and try again.':
    'Limite di richieste raggiunto. Attendi un momento e riprova.',
  'Network error: the request did not reach the server.':
    'Errore di rete: la richiesta non ha raggiunto il server.',
}
