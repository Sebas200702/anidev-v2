/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_ID: Record<string, string> = {
  'Keeping and deleting data': 'Penyimpanan dan penghapusan data',
  'How long data is kept and how to remove it':
    'Berapa lama data disimpan dan cara menghapusnya',
  'How long': 'Lama penyimpanan',
  'How to remove it': 'Cara menghapusnya',
  'Account data': 'Data akun',
  'While your account exists.': 'Selama akun Anda masih ada.',
  [`Write to ${MAIL} from the address of the account.`]: `Kirim email ke ${MAIL} dari alamat akun tersebut.`,
  'Recent searches': 'Pencarian terbaru',
  'Only your 50 latest are kept.': 'Hanya 50 terbaru yang disimpan.',
  'Removed with your account.': 'Dihapus bersama akun Anda.',
  'Your IP address for rate limits': 'Alamat IP Anda untuk batas laju',
  'About a minute, in the cache.': 'Sekitar satu menit, di cache.',
  'Nothing to do; it is only used to apply rate limits.':
    'Tidak perlu tindakan apa pun; hanya dipakai untuk menerapkan batas laju.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Sidik jari pencarian gambar (jika kontribusi dibiarkan aktif)',
  'Kept in the search index once verified; discarded if rejected.':
    'Disimpan di indeks pencarian setelah diverifikasi; dibuang jika ditolak.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Nonaktifkan Bantu tingkatkan pencarian gambar di Pengaturan → Privasi.',
  'Player settings, queue, positions and cookies in your browser':
    'Pengaturan pemutar, antrean, posisi, dan cookie di browser Anda',
  'Until you clear them.': 'Sampai Anda menghapusnya.',
  'Clear the site data in your browser settings.':
    'Hapus data situs di pengaturan browser Anda.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `Data akun tetap ada selama akun Anda masih ada. Untuk menghapus akun atau sebagian datanya, kirim email ke ${MAIL} dari alamat akun tersebut. Menghapus akun juga menghapus profil, daftar, progres, playlist, dan riwayat pencariannya.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Untuk menghapus data yang disimpan di browser Anda (pengaturan pemutar, antrean, posisi lokal, cookie), hapus data situs di pengaturan browser.',
  'Your choices': 'Pilihan Anda',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Anda dapat menggunakan AniDev tanpa akun, memblokir cookie (Anda tidak akan bisa masuk), serta meminta salinan, perbaikan, atau penghapusan data Anda lewat email. Kolom preferensi di profil Anda bersifat opsional.',
  'Changes and contact': 'Perubahan dan kontak',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Saat kebijakan ini berubah, tanggal di bagian atas ikut berubah. Pertanyaan tentangnya dapat disampaikan lewat [halaman kontak](/contact) atau ${MAIL}.`,
}
