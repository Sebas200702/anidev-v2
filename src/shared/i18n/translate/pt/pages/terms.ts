/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_PT: Record<string, string> = {
  'Terms of use - AniDev': 'Termos de uso - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'Os termos para usar o AniDev: contas, conteúdo de terceiros, disponibilidade e responsabilidade.',
  'Terms of use': 'Termos de uso',
  'The ground rules for using AniDev.': 'As regras básicas para usar o AniDev.',
  'At a glance': 'Visão rápida',
  'Free, as is': 'Grátis, no estado em que está',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'O AniDev é um catálogo e player gratuito de anime, mangá e música, oferecido no estado em que está.',
  'Use it in good faith': 'Use de boa-fé',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'Não quebre, não sobrecarregue nem extraia dados além da [API](/docs) documentada e seus limites de requisições.',
  'Accounts are personal': 'Contas são pessoais',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'A conta é opcional. Proteja sua senha e mantenha seu conteúdo respeitoso; você pode pedir a exclusão a qualquer momento.',
  'Content is third-party': 'O conteúdo é de terceiros',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'O AniDev não hospeda vídeos. Os episódios e dados do catálogo pertencem a seus provedores e proprietários.',
  'No warranties': 'Sem garantias',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Feito por voluntários, pode ficar lento ou fora do ar, e os autores não são responsáveis na medida permitida por lei.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'O código é público e regido pela licença do repositório, não por estes termos.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'Ao usar o AniDev, você concorda com estes termos. Se não concordar, não use o site. O AniDev é um catálogo e player gratuito de anime, mangá e música, oferecido no estado em que está.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Use para si e de boa-fé: não quebre o site, não o sobrecarregue, não extraia dados além da [API](/docs) documentada e seus [limites de requisições](/docs#rate-limits), não procure falhas sem pedir permissão nem o use para prejudicar outras pessoas.',
  Accounts: 'Contas',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'A conta é opcional e pessoal. Informe dados corretos e proteja sua senha; você é responsável pelo que acontece na sua conta.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Mantenha suas imagens e nomes de perfil dentro da lei e respeitosos. Podemos remover conteúdo ou encerrar uma conta que abuse do serviço ou de outras pessoas.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Você pode pedir a exclusão da conta a qualquer momento escrevendo para o endereço da [página de contato](/contact). Veja a [política de privacidade](/privacy) para saber o que é removido.',
  'Third-party content': 'Conteúdo de terceiros',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'O AniDev não hospeda arquivos de vídeo. Os episódios e as mídias de abertura e encerramento vêm de provedores terceiros e não são armazenados pelo AniDev. Os dados e artes do catálogo vêm do MyAnimeList, AniList, TheTVDB, fanart.tv e AnimeThemes, e pertencem a seus respectivos proprietários.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'Não controlamos esses provedores, portanto não podemos prometer que qualquer episódio, fonte, legenda ou dublagem esteja disponível, correta ou legal no seu país. Verifique o que você tem permissão para assistir onde mora.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Se você detém direitos sobre algo vinculado pelo AniDev e quer que seja removido, escreva para ${MAIL} informando a página e o que deseja remover.`,
  'Availability and liability': 'Disponibilidade e responsabilidade',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'O AniDev é feito por voluntários e fornecido sem garantias de qualquer tipo. Pode ficar lento, mudar ou sair do ar sem aviso. Na medida permitida por lei, os autores não se responsabilizam por perdas decorrentes do uso do site ou da confiança em seus dados.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `O código-fonte é público no [GitHub](${REPO_URL}) e é regido pela licença desse repositório, não por estes termos. Relate problemas no [issue tracker](${ISSUES_URL}).`,
  Changes: 'Alterações',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Podemos atualizar estes termos. A data no topo mostra a versão mais recente; usar o site após uma mudança significa que você a aceita. Em caso de dúvidas, acesse a [página de contato](/contact).',
}
