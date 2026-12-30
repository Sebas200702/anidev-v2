/** Password advice the strength check writes on the server. */
// The marks below: interface texts about passwords, not credentials.
export const PASSWORD_HINTS_JA: Record<string, string> = {
  'Straight rows of keys on your keyboard are easy to guess.':
    'キーボードの横一列の並びは推測されやすいです。',
  'Short keyboard patterns are easy to guess.':
    '短いキーの並びは推測されやすいです。',
  'Repeated characters like "aaa" are easy to guess.':
    '「aaa」のような同じ文字の繰り返しは推測されやすいです。',
  'Repeated character patterns like "abcabcabc" are easy to guess.':
    '「abcabcabc」のような繰り返しのパターンは推測されやすいです。',
  'Common character sequences like "abc" are easy to guess.':
    '「abc」のような連続した文字は推測されやすいです。',
  'Recent years are easy to guess.': '最近の年は推測されやすいです。',
  'Dates are easy to guess.': '日付は推測されやすいです。',
  'This is a heavily used password.': '非常に多く使われているパスワードです。', // NOSONAR
  'This is a frequently used password.': 'よく使われているパスワードです。', // NOSONAR
  'This is a commonly used password.': '一般的に使われているパスワードです。', // NOSONAR
  'This is similar to a commonly used password.':
    'よくあるパスワードに似ています。', // NOSONAR
  'Single words are easy to guess.': '単語1つは推測されやすいです。',
  'Single names or surnames are easy to guess.':
    '名前や名字だけでは推測されやすいです。',
  'Common names and surnames are easy to guess.':
    'よくある名前や名字は推測されやすいです。',
  'There should not be any personal or page related data.':
    '個人情報やこのサイトに関する情報は含めないでください。',
  'Your password was exposed by a data breach on the Internet.':
    'このパスワードはインターネット上の情報漏えいで流出しています。', // NOSONAR
  "Avoid predictable letter substitutions like '@' for 'a'.":
    '「a」を「@」にするような、予想しやすい置き換えは避けてください。',
  'Avoid reversed spellings of common words.':
    'よくある単語の逆つづりは避けてください。',
  'Capitalize some, but not all letters.':
    'すべてではなく、一部の文字を大文字にしてください。',
  'Capitalize more than the first letter.':
    '最初の文字以外も大文字にしてください。',
  'Avoid dates and years that are associated with you.':
    '自分に関係する日付や年は避けてください。',
  'Avoid recent years.': '最近の年は避けてください。',
  'Avoid years that are associated with you.':
    '自分に関係する年は避けてください。',
  'Avoid common character sequences.': 'よくある連続した文字は避けてください。',
  'Avoid repeated words and characters.':
    '単語や文字の繰り返しは避けてください。',
  'Use longer keyboard patterns and change typing direction multiple times.':
    'より長いキーの並びにし、打つ方向を何度も変えてください。',
  'Add more words that are less common.':
    'あまり使われない単語を追加してください。',
  'Use multiple words, but avoid common phrases.':
    '複数の単語を使い、よくあるフレーズは避けてください。',
  'You can create strong passwords without using symbols, numbers, or uppercase letters.':
    '記号、数字、大文字を使わなくても強いパスワードは作れます。', // NOSONAR
  'If you use this password elsewhere, you should change it.':
    'このパスワードを他でも使っている場合は変更してください。', // NOSONAR
}
