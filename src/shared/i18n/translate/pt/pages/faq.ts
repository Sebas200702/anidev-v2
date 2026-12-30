/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_PT: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Perguntas frequentes - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Respostas sobre contas, reprodução, fontes, conteúdo adulto e seus dados no AniDev.',
  'Frequently asked questions': 'Perguntas frequentes',
  'Quick answers about accounts, playback and your data.':
    'Respostas rápidas sobre contas, reprodução e seus dados.',
  'Question topics': 'Temas das perguntas',
  question: 'pergunta',
  'Still stuck?': 'Ainda com dúvidas?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Se a resposta não estiver aqui, escreva para nós ou abra uma issue. Diga em qual página você estava e o que esperava.',
  'Contact us': 'Fale conosco',
  'Using AniDev': 'Como usar o AniDev',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'Não. Você pode explorar o catálogo e assistir sem uma, e o player guarda sua posição no seu próprio navegador. Uma conta adiciona listas, playlists, salas AniParty e um progresso que acompanha você entre dispositivos. Você pode se cadastrar com e-mail e senha ou com o Google.',
  'Does it cost anything?': 'Custa alguma coisa?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'Não. O AniDev é gratuito e não exibe anúncios. É um projeto de código aberto: o código é público no [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    'Posso trazer minha lista do MyAnimeList ou AniList?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Sim, se você tiver uma conta. A importação lê uma lista **pública** do MyAnimeList ou AniList pelo nome de usuário e adiciona os animes correspondentes à sua lista (até as 5000 entradas atualizadas mais recentemente). Importar de novo é seguro: atualiza as entradas em vez de duplicá-las, e seus favoritos nunca são alterados. Uma lista privada não pode ser importada.',
  'What is AniParty?': 'O que é o AniParty?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'As salas AniParty permitem que usuários conectados assistam juntos: a reprodução e a fila ficam sincronizadas para todos na sala. Veja [Sobre](/about) para conhecer. Uma sala pode ser pública, apenas por convite (com código) ou protegida por senha.',
  'Playback and sources': 'Reprodução e fontes',
  'Why does an episode not play?': 'Por que um episódio não reproduz?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'O AniDev não hospeda vídeos. Os episódios vêm de provedores terceiros, e um provedor pode ficar lento, mudar seus arquivos ou sair do ar. O player tenta as outras fontes disponíveis quando uma falha e memoriza para todos quais fontes estão com falha. Se um episódio ainda não reproduzir, tente mais tarde ou [relate o problema](/contact).',
  'Are subtitles and dubs available?': 'Há legendas e dublagem?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Quando uma fonte oferece. Cada fonte é marcada como legendada ou dublada, e os idiomas de legenda e áudio disponíveis dependem do provedor, por isso variam de um anime e episódio para outro.',
  'Does AniDev store my playback position?':
    'O AniDev armazena minha posição de reprodução?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Sim. Sem conta, ela fica no seu navegador (armazenamento local). Com conta, também é salva no nosso banco de dados para você retomar em outro dispositivo.',
  'Content and data': 'Conteúdo e dados',
  'Where does the catalog data come from?': 'De onde vêm os dados do catálogo?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'Do MyAnimeList e AniList, com artes do TheTVDB e fanart.tv. Veja [Sobre](/about) para detalhes.',
  'Is adult content shown?': 'Conteúdo adulto é exibido?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'Títulos classificados para adultos ficam ocultos por padrão na exploração e nos resultados de busca.',
  'What does AniDev store about me?': 'O que o AniDev armazena sobre mim?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Apenas o que os recursos que você usa precisam: sua conta e perfil, suas listas e progresso, suas buscas recentes e o avatar ou banner que você enviar. A [página de privacidade](/privacy) lista tudo.',
  'How do I delete my account or my data?':
    'Como excluo minha conta ou meus dados?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Escreva para ${MAIL} do endereço da sua conta e nós a removeremos. Seu histórico de busca é limitado às 50 buscas mais recentes.`,
  'Getting help': 'Obter ajuda',
  'How do I report a bug or suggest something?':
    'Como relato um bug ou sugiro algo?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Abra uma issue no [GitHub](${ISSUES_URL}) ou escreva para ${MAIL}. Diga em qual página você estava e o que esperava; capturas de tela ajudam.`,
  'Is there an API?': 'Existe uma API?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Sim, uma API JSON pública e somente leitura do catálogo. Veja a [documentação](/docs).',
}
