/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_PT: Record<string, string> = {
  'Keeping and deleting data': 'Retenção e exclusão de dados',
  'How long data is kept and how to remove it':
    'Por quanto tempo os dados são mantidos e como removê-los',
  'How long': 'Por quanto tempo',
  'How to remove it': 'Como remover',
  'Account data': 'Dados da conta',
  'While your account exists.': 'Enquanto sua conta existir.',
  [`Write to ${MAIL} from the address of the account.`]: `Escreva para ${MAIL} do endereço da conta.`,
  'Recent searches': 'Buscas recentes',
  'Only your 50 latest are kept.': 'Apenas as 50 últimas são mantidas.',
  'Removed with your account.': 'Removidas junto com sua conta.',
  'Your IP address for rate limits':
    'Seu endereço IP para limites de requisições',
  'About a minute, in the cache.': 'Cerca de um minuto, no cache.',
  'Nothing to do; it is only used to apply rate limits.':
    'Nada a fazer; ele só é usado para aplicar os limites de requisições.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Impressões digitais da busca por imagem (se você deixar a contribuição ativada)',
  'Kept in the search index once verified; discarded if rejected.':
    'Mantidas no índice de busca depois de verificadas; descartadas se rejeitadas.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Desative “Ajude a melhorar a busca por imagem” em Configurações → Privacidade.',
  'Player settings, queue, positions and cookies in your browser':
    'Configurações do player, fila, posições e cookies no seu navegador',
  'Until you clear them.': 'Até você apagá-los.',
  'Clear the site data in your browser settings.':
    'Limpe os dados do site nas configurações do navegador.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `Os dados da conta permanecem enquanto a conta existir. Para excluir sua conta ou qualquer um dos dados, escreva para ${MAIL} do endereço da conta. Excluir uma conta também remove o perfil, as listas, o progresso, as playlists e o histórico de busca.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Para remover dados guardados no navegador (configurações do player, fila, posições locais, cookies), limpe os dados do site nas configurações do navegador.',
  'Your choices': 'Suas escolhas',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Você pode usar o AniDev sem conta, bloquear cookies (não será possível entrar) e pedir por e-mail uma cópia, correção ou exclusão dos seus dados. Os campos de preferências do perfil são opcionais.',
  'Changes and contact': 'Alterações e contato',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Quando esta política muda, a data no topo muda junto. Dúvidas sobre ela vão para a [página de contato](/contact) ou para ${MAIL}.`,
}
