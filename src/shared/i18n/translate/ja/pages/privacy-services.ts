/** Privacy page: cookies, browser storage and image search. */
export const PRIVACY_SERVICES_JA: Record<string, string> = {
  'Cookies and local storage': 'Cookieとローカルストレージ',
  'We use only what the site needs to work; there are no advertising or cross-site tracking cookies.':
    'サイトの動作に必要なもののみを使用します。広告用やサイト横断の追跡Cookieはありません。',
  'Cookies and browser storage': 'Cookieとブラウザストレージ',
  Purpose: '目的',
  '`session_token`, `session_data` (cookies)':
    '`session_token`、`session_data`（Cookie）',
  'Keep you signed in. Set only when you sign in.':
    'ログイン状態を維持します。ログインした場合にのみ設定されます。',
  '`manga-language` (cookie)': '`manga-language`（Cookie）',
  'Remember your preferred manga chapter language.':
    'マンガのチャプターの優先言語を記憶します。',
  '`anidev:player:*` (local storage)':
    '`anidev:player:*`（ローカルストレージ）',
  'Player preferences, your queue and playback positions on this device.':
    'この端末のプレーヤー設定、キュー、再生位置',
  'Cloudflare, which serves the site, may measure aggregate traffic with its Web Analytics; it does not use cookies for that.':
    'サイトを配信するCloudflareは、Web Analyticsで全体のアクセス量を計測する場合があります。その際にCookieは使用しません。',
  'Image search': '画像検索',
  'Searching by image': '画像による検索',
  'When you search by image, we may send that image to third-party AI services that identify the anime. Some of them may use it to improve their models.':
    '画像で検索すると、アニメを特定する第三者のAIサービスにその画像を送信することがあります。一部のサービスは、モデルの改善に利用する場合があります。',
  'Help improve image search': '画像検索の改善に協力する',
  'While you watch an episode, your browser computes perceptual fingerprints (short numeric hashes) of a few video frames per second and sends them to AniDev together with the episode and the timestamps, so image search can learn which scene is where. We send no images and no account data; your IP address is only used hashed, to apply abuse limits. Fingerprints accepted after verification are kept as part of the search index; rejected ones are discarded. It is on by default and works with or without an account. Turn it off any time with **Help improve image search** in Settings → Privacy.':
    'エピソードの視聴中、ブラウザは毎秒数フレームの知覚フィンガープリント（短い数値ハッシュ）を計算し、エピソードとタイムスタンプとともにAniDevに送信します。これにより画像検索は、どのシーンがどこにあるかを学習します。画像やアカウント情報は送信しません。IPアドレスは、不正利用の制限を適用するためにハッシュ化した形でのみ使用します。検証を経て受け付けたフィンガープリントは検索インデックスの一部として保持し、却下したものは破棄します。この機能は初期状態でオンで、アカウントの有無にかかわらず動作します。「設定 → プライバシー」の**画像検索の改善に協力する**でいつでもオフにできます。',
}
