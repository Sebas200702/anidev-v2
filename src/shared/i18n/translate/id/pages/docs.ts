/** API documentation: frame, conventions and the Try-it panel. */
export const DOCS_ID: Record<string, string> = {
  'API documentation - AniDev': 'Dokumentasi API - AniDev',
  'Public read-only JSON API of the AniDev catalog: endpoints, parameters, live example responses and a console to try them.':
    'API JSON publik hanya-baca dari katalog AniDev: endpoint, parameter, contoh respons langsung, dan konsol untuk mencobanya.',
  Developers: 'Pengembang',
  'A public API for the catalog.': 'API publik untuk katalog.',
  'No key. No account.': 'Tanpa kunci. Tanpa akun.',
  'Read-only JSON over HTTPS. Every endpoint below shows its real parameters, a live response and a console to try it.':
    'JSON hanya-baca melalui HTTPS. Setiap endpoint di bawah menampilkan parameter aslinya, respons langsung, dan konsol untuk mencobanya.',
  '{count} endpoints · Last updated {date}':
    '{count} endpoint · Terakhir diperbarui {date}',
  '{count} endpoint': '{count} endpoint',
  '{count} endpoints': '{count} endpoint',
  Conventions: 'Konvensi',
  'Base URL': 'URL dasar',
  'Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit.':
    'Publik dan hanya-baca. Tanpa kunci, tanpa akun. Disediakan apa adanya, tanpa jaminan ketersediaan; simpan hasil ambilan di cache dan patuhi batas laju.',
  'Rate limits': 'Batas laju',
  'Limits apply per IP in one-minute windows. Going over answers `429` with a `Retry-After` header.':
    'Batas berlaku per IP dalam jendela satu menit. Jika terlampaui, responsnya `429` dengan header `Retry-After`.',
  'General API': 'API umum',
  '60 requests': '60 permintaan',
  'Manga page images': 'Gambar halaman manga',
  '600 requests': '600 permintaan',
  'Optimized images (/media)': 'Gambar teroptimasi (/media)',
  '300 cache misses; hits are capped at 3000':
    '300 cache miss; hit dibatasi 3000',
  Caching: 'Cache',
  'Catalog responses that do not depend on who asks are `Cache-Control: public`. Honor the header instead of polling. Error responses are never cached.':
    'Respons katalog yang tidak bergantung pada siapa peminta memakai `Cache-Control: public`. Patuhi header tersebut alih-alih melakukan polling. Respons error tidak pernah di-cache.',
  'Lists and search: browsers keep them 1 minute, the CDN up to 5.':
    'Daftar dan pencarian: browser menyimpannya 1 menit, CDN hingga 5 menit.',
  'Per-id details: browsers keep them 5 minutes, the CDN up to 1 hour.':
    'Detail per ID: browser menyimpannya 5 menit, CDN hingga 1 jam.',
  'Never cached.': 'Tidak pernah di-cache.',
  'Response envelope': 'Amplop respons',
  'Envelope example': 'Contoh amplop',
  'The payload, or null when the request failed.':
    'Muatan data, atau null jika permintaan gagal.',
  'The HTTP status, repeated in the body.':
    'Status HTTP, diulang di dalam body.',
  'Human-readable message (failures only).':
    'Pesan yang mudah dibaca (hanya saat gagal).',
  'Stable error code you can branch on (failures only).':
    'Kode error stabil yang bisa dipakai untuk percabangan (hanya saat gagal).',
  'Pagination (page, total, hasNext) or extra details.':
    'Paginasi (page, total, hasNext) atau detail tambahan.',
  Errors: 'Error',
  'A failure keeps the envelope: `data` is `null` and `error` plus `code` say why.':
    'Kegagalan tetap memakai amplop: `data` bernilai `null`, sedangkan `error` dan `code` menjelaskan penyebabnya.',
  'Common error codes': 'Kode error umum',
  Status: 'Status',
  Meaning: 'Arti',
  'A parameter is missing or invalid.':
    'Ada parameter yang hilang atau tidak valid.',
  'No such resource; each kind has its own *_NOT_FOUND code.':
    'Sumber daya tidak ada; tiap jenis memiliki kode *_NOT_FOUND sendiri.',
  'Too many requests; wait for Retry-After seconds.':
    'Terlalu banyak permintaan; tunggu sejumlah detik sesuai Retry-After.',
  'The database failed. Retry later.': 'Basis data gagal. Coba lagi nanti.',
  'An upstream service failed or timed out.':
    'Layanan hulu gagal atau melewati batas waktu.',
  'Component showcase': 'Etalase komponen',
  'Design system': 'Sistem desain',
  Endpoints: 'Endpoint',
  'API reference (menu)': 'Referensi API (menu)',
  'API reference': 'Referensi API',
  Health: 'Kesehatan',
  'cache {profile}': 'cache {profile}',
  Parameters: 'Parameter',
  'Parameters of {path}': 'Parameter {path}',
  'Code samples': 'Contoh kode',
  'Code sample language': 'Bahasa contoh kode',
  Request: 'Permintaan',
  'Example response': 'Contoh respons',
  'Example response of {path}': 'Contoh respons {path}',
  Response: 'Respons',
  'live example, trimmed': 'contoh langsung, dipangkas',
  'static example': 'contoh statis',
  'Try it': 'Coba',
  'No parameters.': 'Tanpa parameter.',
  In: 'Lokasi',
  Description: 'Deskripsi',
  required: 'wajib',
  '{min} to {max}': '{min} sampai {max}',
  '{min} to {max} chars': '{min} sampai {max} karakter',
  'min {value}': 'min. {value}',
  'max {value}': 'maks. {value}',
  'min {value} chars': 'min. {value} karakter',
  'max {value} chars': 'maks. {value} karakter',
  'default ({value})': 'bawaan ({value})',
  unset: 'tidak diatur',
  'This endpoint takes no parameters.':
    'Endpoint ini tidak menerima parameter.',
  'Send request': 'Kirim permintaan',
  'Sending...': 'Mengirim...',
  'Copy as curl': 'Salin sebagai curl',
  'Fill in {names} first.': 'Isi {names} terlebih dahulu.',
  'No response': 'Tidak ada respons',
  'Response body': 'Body respons',
  'Could not copy': 'Tidak dapat menyalin',
  'Rate limited. Try again in {seconds}s.':
    'Batas laju tercapai. Coba lagi dalam {seconds} dtk.',
  'Rate limited. Wait a moment and try again.':
    'Batas laju tercapai. Tunggu sebentar lalu coba lagi.',
  'Network error: the request did not reach the server.':
    'Error jaringan: permintaan tidak sampai ke server.',
}
