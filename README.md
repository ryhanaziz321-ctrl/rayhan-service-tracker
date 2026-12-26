# Rayhan Service Tracker

Aplikasi web lokal sederhana, modern, dan cepat untuk mencatat servis elektronik rumah tangga milik **Rayhan Service Elektronik Rumah Tangga**. Dibangun dengan HTML, CSS, dan JavaScript murni tanpa perlu server atau database.

## Isi Folder

- `index.html` — Struktur halaman utama dan dialog (tambah/edit servis, nota thermal, pengaturan usaha, konfirmasi, dan impor JSON).
- `styles.css` — Desain mode gelap (*dark mode*) responsif untuk PC & HP serta aturan cetak struk thermal **58 mm / 80 mm**.
- `app.js` — Logika aplikasi, penyimpanan `localStorage`, nomor nota otomatis (`RST-001`), statistik, filter/pencarian, serta backup/restore JSON.

## Cara Menggunakan

1. Cukup klik dua kali file `index.html` untuk membukanya langsung di browser (Chrome, Edge, Firefox, atau Safari).
2. Semua data tersimpan otomatis di `localStorage` browser perangkat tersebut.
3. Saat pertama kali dibuka, tersedia 5 contoh data servis awal yang bisa langsung dicoba atau dihapus kapan saja lewat banner/menu **Pengaturan Usaha**.

## Fitur Utama

- **Input, Edit & Hapus Servis** dengan nomor nota otomatis (`RST-001`, `RST-002`, dst.).
- **Kolom Lengkap**: Nama pelanggan, nomor WhatsApp, jenis barang (*TV LED/CRT, Kipas Angin, Amplifier/Audio, Setrika, Mesin Cuci, Rice Cooker, Blender, Lainnya* — otomatis muncul kolom nama barang kustom saat memilih *Lainnya*), merek/model, gejala kerusakan, estimasi biaya, biaya akhir, catatan teknisi, tanggal masuk, dan status.
- **Ubah Status Cepat**: Langsung dari tabel/kartu (*Antre / Dicek*, *Tunggu Sparepart*, *Selesai*, *Sudah Diambil*).
- **Statistik Otomatis**: Total Servis Aktif, Menunggu Sparepart, dan Selesai Bulan Ini.
- **Pencarian & Filter**: Cari berdasarkan nama pelanggan, jenis barang, merek, no. nota, atau no. WA, lalu filter per status.
- **Cetak Nota Thermal (58 mm / 80 mm)**: Klik **Cetak Nota**, pilih lebar kertas, lalu klik **Cetak / Simpan PDF**.
  - *Tips cetak*: Atur **Margins** ke `None`, **Scale** `100%`, dan matikan opsi **Headers and footers**.
- **Pengaturan Usaha**: Atur nama usaha, alamat, nomor WA bengkel, catatan kaki/garansi nota, dan ukuran kertas default.
- **Backup & Restore JSON**: Gunakan **Export JSON** untuk mengunduh cadangan data, dan **Import JSON** untuk menggabungkan (*Merge*) atau mengganti (*Replace*) data.
