/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_JA: Record<string, string> = {
  'API documentation - AniDev': 'APIドキュメント - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'AniDevカタログの公開読み取り専用JSON API：エンドポイント、パラメーター、実際のレスポンス例、試せるコンソール。',
  Developers: '開発者向け',
  'A public API for the catalog.': 'カタログの公開API。',
  'No key. No account.': 'キー不要。アカウント不要。',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'HTTPSで使える読み取り専用のJSONです。以下の各エンドポイントには、実際のパラメーター、ライブレスポンス、試せるコンソールがあります。',
  '{count} endpoints · Last updated {date}':
    '{count}件のエンドポイント · 最終更新日{date}',
  '{count} endpoint': '{count}件のエンドポイント',
  '{count} endpoints': '{count}件のエンドポイント',
  Conventions: '基本ルール',
  'Base URL': 'ベースURL',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    '公開の読み取り専用です。キーもアカウントも不要です。稼働保証はなく現状のまま提供します。取得したデータはキャッシュし、レート制限内でご利用ください。',
  'Rate limits': 'レート制限',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    '制限はIPごとに1分単位で適用されます。超過すると`429`と`Retry-After`ヘッダーを返します。',
  'General API': '一般API',
  '60 requests': '60リクエスト',
  'Manga page images': 'マンガのページ画像',
  '600 requests': '600リクエスト',
  'Optimized images (/media)': '最適化画像（/media）',
  '300 cache misses; hits are capped at 3000':
    'キャッシュミス300件。ヒットの上限は3000件',
  Caching: 'キャッシュ',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    '利用者に依存しないカタログのレスポンスは`Cache-Control: public`です。ポーリングせず、このヘッダーに従ってください。エラーレスポンスはキャッシュされません。',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    '一覧と検索：ブラウザは1分、CDNは最大5分保持します。',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'IDごとの詳細：ブラウザは5分、CDNは最大1時間保持します。',
  'Never cached.': 'キャッシュしません。',
  'Response envelope': 'レスポンスの形式',
  'Envelope example': '形式の例',
  'The payload, or null when the request failed.':
    'データ本体。リクエストが失敗した場合はnullです。',
  'The HTTP status, repeated in the body.':
    'HTTPステータス。本文にも含まれます。',
  'Human-readable message (failures only).':
    '人が読めるメッセージ（失敗時のみ）。',
  'Stable error code you can branch on (failures only).':
    '分岐に使える固定のエラーコード（失敗時のみ）。',
  'Pagination (page, total, hasNext) or extra details.':
    'ページ情報（page、total、hasNext）や追加の詳細。',
  Errors: 'エラー',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    '失敗時も同じ形式で、`data`は`null`になり、`error`と`code`が理由を示します。',
  'Common error codes': '主なエラーコード',
  Status: 'ステータス',
  Meaning: '意味',
  'A parameter is missing or invalid.':
    'パラメーターが不足しているか無効です。',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    '該当するリソースがありません。種類ごとに固有の*_NOT_FOUNDコードがあります。',
  'Too many requests; wait for Retry-After seconds.':
    'リクエストが多すぎます。Retry-Afterの秒数だけ待ってください。',
  'The database failed. Retry later.':
    'データベースでエラーが発生しました。後で再試行してください。',
  'An upstream service failed or timed out.':
    '外部サービスが失敗したか、タイムアウトしました。',
  'Component showcase': 'コンポーネントショーケース',
  'Design system': 'デザインシステム',
  Endpoints: 'エンドポイント',
  'API reference (menu)': 'APIリファレンス（メニュー）',
  'API reference': 'APIリファレンス',
  Health: '稼働状態',
  'cache {profile}': 'キャッシュ {profile}',
  Parameters: 'パラメーター',
  'Parameters of {path}': '{path}のパラメーター',
  'Code samples': 'コードサンプル',
  'Code sample language': 'サンプルの言語',
  Request: 'リクエスト',
  'Example response': 'レスポンス例',
  'Example response of {path}': '{path}のレスポンス例',
  Response: 'レスポンス',
  'live example, trimmed': 'ライブ例（抜粋）',
  'static example': '固定の例',
  'Try it': '試す',
  'No parameters.': 'パラメーターはありません。',
  In: '場所',
  Description: '説明',
  required: '必須',
  '{min} to {max}': '{min}～{max}',
  '{min} to {max} chars': '{min}～{max}文字',
  'min {value}': '最小{value}',
  'max {value}': '最大{value}',
  'min {value} chars': '最小{value}文字',
  'max {value} chars': '最大{value}文字',
  'default ({value})': '既定値（{value}）',
  unset: '未指定',
  'This endpoint takes no parameters.':
    'このエンドポイントにパラメーターはありません。',
  'Send request': 'リクエストを送信',
  'Sending...': '送信中...',
  'Copy as curl': 'curlとしてコピー',
  'Fill in {names} first.': '先に{names}を入力してください。',
  'No response': '応答なし',
  'Response body': 'レスポンス本文',
  'Could not copy': 'コピーできませんでした',
  'Rate limited. Try again in {seconds}s.':
    'レート制限中です。{seconds}秒後にもう一度お試しください。',
  'Rate limited. Wait a moment and try again.':
    'レート制限中です。少し待ってからもう一度お試しください。',
  'Network error: the request did not reach the server.':
    'ネットワークエラー：リクエストがサーバーに届きませんでした。',
}
