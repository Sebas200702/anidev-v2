/** FAQ page. */
// The marks below: interface texts about passwords, not credentials.
export const FAQ_JA: Record<string, string> = {
  'Frequently asked questions - AniDev': 'よくある質問 - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'AniDevのアカウント、再生、配信元、成人向けコンテンツ、データに関する回答。',
  'Frequently asked questions': 'よくある質問',
  'Quick answers about accounts, playback and your data.':
    'アカウント、再生、データについての簡単な回答。',
  'Question topics': '質問のトピック',
  question: '問',
  'Still stuck?': '解決しませんか？',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'ここに答えがない場合は、メールかIssueでお知らせください。開いていたページと期待した動作をお書きください。',
  'Contact us': 'お問い合わせ',
  'Using AniDev': 'AniDevの使い方',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'いいえ。アカウントなしでもカタログの閲覧と視聴ができ、再生位置はお使いのブラウザに保存されます。アカウントを作ると、リスト、プレイリスト、AniPartyルーム、端末をまたいだ進捗の引き継ぎが利用できます。メールアドレスとパスワード、またはGoogleで登録できます。', // NOSONAR
  'Does it cost anything?': '料金はかかりますか？',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'いいえ。AniDevは無料で、広告もありません。オープンソースプロジェクトで、コードは[GitHub](https://github.com/Sebas200702/anidev-v2)で公開しています。',
  'Can I move my list from MyAnimeList or AniList?':
    'MyAnimeListやAniListのリストを移行できますか？',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'はい、アカウントがあれば可能です。リスト取り込みは、ユーザー名から**公開**されているMyAnimeListまたはAniListのリストを読み込み、一致するアニメを自分のリストに追加します（最近更新された順に最大5000件）。再取り込みしても安全です。項目は重複せず更新され、お気に入りは変更されません。非公開のリストは取り込めません。',
  'What is AniParty?': 'AniPartyとは何ですか？',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'AniPartyのルームでは、ログインしたユーザー同士が一緒に視聴できます。再生とキューはルーム内の全員で同期されます。詳しくは[概要](/about)をご覧ください。ルームは公開、招待制（コード）、パスワード保護から選べます。',
  'Playback and sources': '再生と配信元',
  'Why does an episode not play?': 'エピソードが再生できないのはなぜですか？',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDevは動画を保管していません。エピソードは第三者の配信元から提供されるため、配信元が遅い、ファイルを変更した、停止しているといった場合があります。ある配信元が失敗すると、プレーヤーは他の配信元を試し、失敗した配信元を全ユーザー向けに記憶します。それでも再生できない場合は、後でもう一度試すか、[ご報告ください](/contact)。',
  'Are subtitles and dubs available?': '字幕や吹替はありますか？',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    '配信元が提供している場合に利用できます。各配信元には字幕版か吹替版かが表示されます。利用できる字幕と音声の言語は配信元によるため、アニメやエピソードごとに異なります。',
  'Does AniDev store my playback position?': 'AniDevは再生位置を保存しますか？',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'はい。アカウントがない場合はブラウザ（ローカルストレージ）に保存されます。アカウントがある場合はデータベースにも保存され、別の端末で続きから再生できます。',
  'Content and data': 'コンテンツとデータ',
  'Where does the catalog data come from?':
    'カタログのデータはどこから来ていますか？',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'MyAnimeListとAniListからで、アートワークはTheTVDBとfanart.tvのものです。詳しくは[概要](/about)をご覧ください。',
  'Is adult content shown?': '成人向けコンテンツは表示されますか？',
  'Adult-rated titles are hidden by default from browse and search results.':
    '成人向け作品は、一覧と検索結果では既定で非表示です。',
  'What does AniDev store about me?': 'AniDevは私の何を保存しますか？',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'ご利用の機能に必要な情報のみです。アカウントとプロフィール、リストと進捗、最近の検索、アップロードしたアイコンやバナーです。[プライバシーページ](/privacy)にすべて記載しています。',
  'How do I delete my account or my data?':
    'アカウントやデータを削除するには？',
  'Write to [contact@anidev.app](mailto:contact@anidev.app) from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.':
    'アカウントのメールアドレスから[contact@anidev.app](mailto:contact@anidev.app)にご連絡いただければ削除します。検索履歴は最新50件までです。',
  'Getting help': 'サポート',
  'How do I report a bug or suggest something?':
    'バグの報告や提案はどうすればできますか？',
  'Open an issue on [GitHub](https://github.com/Sebas200702/anidev-v2/issues) or write to [contact@anidev.app](mailto:contact@anidev.app). Say what page you were on and what you expected; screenshots help.':
    '[GitHub](https://github.com/Sebas200702/anidev-v2/issues)でIssueを作成するか、[contact@anidev.app](mailto:contact@anidev.app)にご連絡ください。開いていたページと期待した動作をお書きください。スクリーンショットがあると助かります。',
  'Is there an API?': 'APIはありますか？',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'はい、カタログ用の公開読み取り専用JSON APIがあります。[ドキュメント](/docs)をご覧ください。',
}
