/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_PT: Record<string, string> = {
  'API documentation - AniDev': 'Documentação da API - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'API JSON pública e somente leitura do catálogo do AniDev: endpoints, parâmetros, respostas de exemplo ao vivo e um console para testá-los.',
  Developers: 'Desenvolvedores',
  'A public API for the catalog.': 'Uma API pública para o catálogo.',
  'No key. No account.': 'Sem chave. Sem conta.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'JSON somente leitura via HTTPS. Cada endpoint abaixo mostra seus parâmetros reais, uma resposta ao vivo e um console para testar.',
  '{count} endpoints · Last updated {date}':
    '{count} endpoints · Última atualização: {date}',
  '{count} endpoint': '{count} endpoint',
  '{count} endpoints': '{count} endpoints',
  Conventions: 'Convenções',
  'Base URL': 'URL base',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Pública e somente leitura. Sem chave, sem conta. Fornecida no estado em que está, sem garantia de disponibilidade; guarde em cache o que buscar e respeite o limite de requisições.',
  'Rate limits': 'Limites de requisições',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'Os limites valem por IP em janelas de um minuto. Ao ultrapassar, a resposta é `429` com um cabeçalho `Retry-After`.',
  'General API': 'API geral',
  '60 requests': '60 requisições',
  'Manga page images': 'Imagens de páginas de mangá',
  '600 requests': '600 requisições',
  'Optimized images (/media)': 'Imagens otimizadas (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 falhas de cache; acertos limitados a 3000',
  Caching: 'Cache',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'As respostas do catálogo que não dependem de quem pergunta são `Cache-Control: public`. Respeite o cabeçalho em vez de consultar repetidamente. Respostas de erro nunca são armazenadas em cache.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Listas e busca: navegadores guardam por 1 minuto; a CDN, até 5.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Detalhes por id: navegadores guardam por 5 minutos; a CDN, até 1 hora.',
  'Never cached.': 'Nunca armazenado em cache.',
  'Response envelope': 'Envelope da resposta',
  'Envelope example': 'Exemplo de envelope',
  'The payload, or null when the request failed.':
    'O conteúdo, ou null quando a requisição falhou.',
  'The HTTP status, repeated in the body.': 'O status HTTP, repetido no corpo.',
  'Human-readable message (failures only).':
    'Mensagem legível por humanos (apenas em falhas).',
  'Stable error code you can branch on (failures only).':
    'Código de erro estável para usar na sua lógica (apenas em falhas).',
  'Pagination (page, total, hasNext) or extra details.':
    'Paginação (page, total, hasNext) ou detalhes extras.',
  Errors: 'Erros',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Uma falha mantém o envelope: `data` é `null`, e `error` mais `code` explicam o motivo.',
  'Common error codes': 'Códigos de erro comuns',
  Status: 'Status',
  Meaning: 'Significado',
  'A parameter is missing or invalid.':
    'Um parâmetro está ausente ou é inválido.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'Recurso inexistente; cada tipo tem seu próprio código *_NOT_FOUND.',
  'Too many requests; wait for Retry-After seconds.':
    'Requisições demais; aguarde os segundos indicados em Retry-After.',
  'The database failed. Retry later.':
    'O banco de dados falhou. Tente mais tarde.',
  'An upstream service failed or timed out.':
    'Um serviço externo falhou ou demorou demais.',
  'Component showcase': 'Vitrine de componentes',
  'Design system': 'Sistema de design',
  Endpoints: 'Endpoints',
  'API reference (menu)': 'Referência da API (menu)',
  'API reference': 'Referência da API',
  Health: 'Saúde',
  'cache {profile}': 'cache {profile}',
  Parameters: 'Parâmetros',
  'Parameters of {path}': 'Parâmetros de {path}',
  'Code samples': 'Exemplos de código',
  'Code sample language': 'Linguagem do exemplo de código',
  Request: 'Requisição',
  'Example response': 'Exemplo de resposta',
  'Example response of {path}': 'Exemplo de resposta de {path}',
  Response: 'Resposta',
  'live example, trimmed': 'exemplo ao vivo, resumido',
  'static example': 'exemplo estático',
  'Try it': 'Testar',
  'No parameters.': 'Sem parâmetros.',
  In: 'Em',
  Description: 'Descrição',
  required: 'obrigatório',
  '{min} to {max}': '{min} a {max}',
  '{min} to {max} chars': '{min} a {max} caracteres',
  'min {value}': 'mín. {value}',
  'max {value}': 'máx. {value}',
  'min {value} chars': 'mín. {value} caracteres',
  'max {value} chars': 'máx. {value} caracteres',
  'default ({value})': 'padrão ({value})',
  unset: 'não definido',
  'This endpoint takes no parameters.': 'Este endpoint não recebe parâmetros.',
  'Send request': 'Enviar requisição',
  'Sending...': 'Enviando...',
  'Copy as curl': 'Copiar como curl',
  'Fill in {names} first.': 'Preencha {names} primeiro.',
  'No response': 'Sem resposta',
  'Response body': 'Corpo da resposta',
  'Could not copy': 'Não foi possível copiar',
  'Rate limited. Try again in {seconds}s.':
    'Limite de requisições atingido. Tente novamente em {seconds}s.',
  'Rate limited. Wait a moment and try again.':
    'Limite de requisições atingido. Aguarde um momento e tente novamente.',
  'Network error: the request did not reach the server.':
    'Erro de rede: a requisição não chegou ao servidor.',
}
