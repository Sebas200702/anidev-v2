/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_ID: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Pertanyaan umum - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Jawaban tentang akun, pemutaran, sumber, konten dewasa, dan data Anda di AniDev.',
  'Frequently asked questions': 'Pertanyaan yang sering diajukan',
  'Quick answers about accounts, playback and your data.':
    'Jawaban singkat tentang akun, pemutaran, dan data Anda.',
  'Question topics': 'Topik pertanyaan',
  question: 'pertanyaan',
  'Still stuck?': 'Masih bingung?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Jika jawabannya tidak ada di sini, tulis kepada kami atau buka isu. Sebutkan halaman yang Anda buka dan yang Anda harapkan.',
  'Contact us': 'Hubungi kami',
  'Using AniDev': 'Menggunakan AniDev',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'Tidak. Anda bisa menjelajahi katalog dan menonton tanpa akun, dan pemutar menyimpan posisi Anda di browser Anda sendiri. Akun menambahkan daftar, playlist, ruang AniParty, dan progres yang mengikuti Anda di berbagai perangkat. Anda bisa mendaftar dengan email dan kata sandi atau dengan Google.',
  'Does it cost anything?': 'Apakah berbayar?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'Tidak. AniDev gratis dan tidak menampilkan iklan. Ini proyek open source: kodenya publik di [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    'Bisakah saya memindahkan daftar dari MyAnimeList atau AniList?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Bisa, jika Anda punya akun. Impor daftar membaca daftar **publik** MyAnimeList atau AniList berdasarkan nama pengguna dan menambahkan anime yang cocok ke daftar Anda (hingga 5000 entri yang paling baru diperbarui). Mengimpor ulang aman: entri diperbarui, bukan diduplikasi, dan favorit Anda tidak pernah diubah. Daftar pribadi tidak dapat diimpor.',
  'What is AniParty?': 'Apa itu AniParty?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'Ruang AniParty memungkinkan pengguna yang sudah masuk menonton bersama: pemutaran dan antrean tetap tersinkron bagi semua di dalam ruang. Lihat [Tentang](/about) untuk gambarannya. Ruang bisa bersifat publik, khusus undangan (dengan kode), atau dilindungi kata sandi.',
  'Playback and sources': 'Pemutaran dan sumber',
  'Why does an episode not play?': 'Mengapa sebuah episode tidak bisa diputar?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDev tidak meng-host video. Episode berasal dari penyedia pihak ketiga, dan penyedia bisa lambat, mengubah berkasnya, atau offline. Pemutar mencoba sumber lain yang tersedia saat satu sumber gagal dan mengingat sumber yang gagal untuk semua orang. Jika episode tetap tidak bisa diputar, coba lagi nanti atau [laporkan](/contact).',
  'Are subtitles and dubs available?':
    'Apakah tersedia subtitle dan sulih suara?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Bila sumber menyediakannya. Setiap sumber ditandai sebagai bersubtitle atau bersulih suara, dan bahasa subtitle serta audio yang tersedia bergantung pada penyedia, sehingga berbeda antar anime dan episode.',
  'Does AniDev store my playback position?':
    'Apakah AniDev menyimpan posisi pemutaran saya?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Ya. Tanpa akun, posisi tersimpan di browser Anda (penyimpanan lokal). Dengan akun, posisi juga disimpan di basis data kami agar Anda bisa melanjutkan di perangkat lain.',
  'Content and data': 'Konten dan data',
  'Where does the catalog data come from?': 'Dari mana asal data katalog?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'Dari MyAnimeList dan AniList, dengan ilustrasi dari TheTVDB dan fanart.tv. Lihat [Tentang](/about) untuk detailnya.',
  'Is adult content shown?': 'Apakah konten dewasa ditampilkan?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'Judul berperingkat dewasa disembunyikan secara bawaan dari hasil jelajah dan pencarian.',
  'What does AniDev store about me?': 'Apa yang disimpan AniDev tentang saya?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Hanya yang diperlukan fitur yang Anda gunakan: akun dan profil, daftar dan progres, pencarian terbaru, serta avatar atau banner yang Anda unggah. [Halaman Privasi](/privacy) mencantumkan semuanya.',
  'How do I delete my account or my data?':
    'Bagaimana cara menghapus akun atau data saya?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Kirim email ke ${MAIL} dari alamat akun Anda dan kami akan menghapusnya. Riwayat pencarian Anda dibatasi pada 50 pencarian terbaru.`,
  'Getting help': 'Mendapatkan bantuan',
  'How do I report a bug or suggest something?':
    'Bagaimana cara melaporkan bug atau memberi saran?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Buka isu di [GitHub](${ISSUES_URL}) atau tulis ke ${MAIL}. Sebutkan halaman yang Anda buka dan yang Anda harapkan; tangkapan layar akan membantu.`,
  'Is there an API?': 'Apakah ada API?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Ada, API JSON publik hanya-baca untuk katalog. Lihat [dokumentasi](/docs).',
}
