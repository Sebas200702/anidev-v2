/** Terms page. */
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const TERMS_ID: Record<string, string> = {
  'Terms of use - AniDev': 'Ketentuan penggunaan - AniDev',
  'The terms for using AniDev: accounts, third-party content, availability and liability.':
    'Ketentuan penggunaan AniDev: akun, konten pihak ketiga, ketersediaan, dan tanggung jawab.',
  'Terms of use': 'Ketentuan penggunaan',
  'The ground rules for using AniDev.': 'Aturan dasar penggunaan AniDev.',
  'At a glance': 'Sekilas',
  'Free, as is': 'Gratis, apa adanya',
  'AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'AniDev adalah katalog dan pemutar gratis untuk anime, manga, dan musik, disediakan apa adanya.',
  'Use it in good faith': 'Gunakan dengan itikad baik',
  'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.':
    'Jangan merusaknya, membebaninya berlebihan, atau mengeruk datanya di luar [API](/docs) yang terdokumentasi beserta batas lajunya.',
  'Accounts are personal': 'Akun bersifat pribadi',
  'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.':
    'Akun bersifat opsional. Jaga kata sandi Anda dan pastikan konten Anda sopan; Anda dapat meminta penghapusannya kapan saja.',
  'Content is third-party': 'Konten milik pihak ketiga',
  'AniDev does not host video. Episodes and catalog data belong to their providers and owners.':
    'AniDev tidak meng-host video. Episode dan data katalog adalah milik penyedia dan pemiliknya.',
  'No warranties': 'Tanpa jaminan',
  'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.':
    'Dibuat oleh sukarelawan, situs ini bisa lambat atau offline, dan para pembuatnya tidak bertanggung jawab sejauh diizinkan hukum.',
  'The code is public and governed by the license in its repository, not by these terms.':
    'Kodenya publik dan diatur oleh lisensi di repositorinya, bukan oleh ketentuan ini.',
  'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.':
    'Dengan menggunakan AniDev, Anda menyetujui ketentuan ini. Jika tidak setuju, mohon jangan gunakan situs ini. AniDev adalah katalog dan pemutar gratis untuk anime, manga, dan musik, disediakan apa adanya.',
  'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.':
    'Gunakan untuk diri sendiri dan dengan itikad baik: jangan merusak situs, membebaninya berlebihan, mengeruk datanya di luar [API](/docs) yang terdokumentasi beserta [batas lajunya](/docs#rate-limits), mencari celah keamanannya tanpa izin, atau memakainya untuk merugikan orang lain.',
  Accounts: 'Akun',
  'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.':
    'Akun bersifat opsional dan pribadi. Berikan data yang akurat dan jaga kata sandi Anda; Anda bertanggung jawab atas apa yang terjadi di akun Anda.',
  'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.':
    'Pastikan gambar profil dan nama Anda sesuai hukum dan sopan. Kami dapat menghapus konten atau menutup akun yang menyalahgunakan layanan atau mengganggu orang lain.',
  'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.':
    'Anda dapat meminta penghapusan akun kapan saja dengan menulis ke alamat di [halaman kontak](/contact). Lihat [kebijakan privasi](/privacy) untuk mengetahui apa yang dihapus.',
  'Third-party content': 'Konten pihak ketiga',
  'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.':
    'AniDev tidak meng-host berkas video. Episode dan media lagu tema berasal dari penyedia pihak ketiga dan tidak disimpan oleh AniDev. Data katalog dan ilustrasi berasal dari MyAnimeList, AniList, TheTVDB, fanart.tv, dan AnimeThemes, serta menjadi milik pemiliknya masing-masing.',
  'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.':
    'Kami tidak mengendalikan penyedia tersebut, sehingga tidak dapat menjamin bahwa episode, sumber, subtitle, atau sulih suara tersedia, akurat, atau legal di negara Anda. Periksa apa yang boleh Anda tonton di tempat tinggal Anda.',
  [`If you own rights to something linked from AniDev and want it removed, write to ${MAIL} with the page and what you want removed.`]: `Jika Anda memegang hak atas sesuatu yang ditautkan dari AniDev dan ingin agar hal itu dihapus, tulis ke ${MAIL} dengan menyertakan halaman dan hal yang ingin dihapus.`,
  'Availability and liability': 'Ketersediaan dan tanggung jawab',
  'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.':
    'AniDev dibuat oleh sukarelawan dan disediakan tanpa jaminan apa pun. Situs ini bisa lambat, berubah, atau offline tanpa pemberitahuan. Sejauh diizinkan hukum, para pembuatnya tidak bertanggung jawab atas kerugian akibat penggunaan situs atau mengandalkan datanya.',
  [`The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`]: `Kode sumbernya publik di [GitHub](${REPO_URL}) dan diatur oleh lisensi di repositori tersebut, bukan oleh ketentuan ini. Laporkan masalah di [pelacak isu](${ISSUES_URL}).`,
  Changes: 'Perubahan',
  'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).':
    'Kami dapat memperbarui ketentuan ini. Tanggal di bagian atas menunjukkan versi terbaru; menggunakan situs setelah perubahan berarti Anda menerimanya. Pertanyaan dapat disampaikan lewat [halaman kontak](/contact).',
}
