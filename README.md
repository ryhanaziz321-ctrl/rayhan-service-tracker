# Rayhan Service Tracker

Aplikasi web lokal sederhana, modern, dan cepat untuk mencatat servis elektronik rumah tangga milik **Rayhan Service Elektronik Rumah Tangga**, hadir dengan tema mode gelap ungu (*Keqing Electro Palette*), cetak nota thermal **58 mm / 80 mm**, serta dukungan sinkronisasi **Google Sheets** antar perangkat (PC & HP) melalui Google Apps Script.

## Isi Folder

- `index.html` — Struktur halaman utama dan dialog (tambah/edit servis, pratinjau nota thermal, pengaturan usaha & sinkronisasi Google Sheets, konfirmasi, dan impor JSON).
- `styles.css` — Desain mode gelap (*dark mode*) bernuansa ungu-gelap pekat (`#0f0c18` / `#191426` / aksen `#a78bfa`), responsif untuk PC & HP, serta aturan cetak struk thermal **58 mm / 80 mm**.
- `app.js` — Logika aplikasi, penyimpanan `localStorage` (fallback/offline), sinkronisasi Google Sheets (`GET`/`POST`), nomor nota otomatis (`RST-001`), statistik, filter/pencarian, serta backup/restore JSON.
- `Code.gs` — Kode Google Apps Script Web App API untuk menghubungkan aplikasi ke Google Sheets.

## Cara Menggunakan

1. Cukup klik dua kali file `index.html` untuk membukanya langsung di browser (Chrome, Edge, Firefox, atau Safari).
2. Secara bawaan aplikasi berjalan di **Mode Lokal** (`localStorage`). Jika URL Web App Google Apps Script diisi di **Pengaturan Usaha**, data otomatis tersinkronisasi dengan Google Sheets di PC maupun HP.
3. Saat pertama kali dibuka, tersedia 5 contoh data servis awal yang bisa langsung dicoba atau dihapus kapan saja lewat banner/menu **Pengaturan Usaha**.

## Panduan Sinkronisasi Google Sheets (`Code.gs`)

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misalnya: `Rayhan Service Tracker`).
2. Klik menu **Extensions → Apps Script**.
3. Hapus kode bawaan (`function myFunction() {}`), lalu salin dan tempel seluruh isi file `Code.gs` ke editor Apps Script, kemudian simpan (`Ctrl+S`).
4. Klik tombol **Deploy → New deployment**.
5. Pada bagian *Select type* (ikon gerigi), pilih **Web app**.
6. Atur:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
7. Klik **Deploy**, lalu klik **Authorize access** dan izinkan akses akun Google Anda (jika muncul peringatan *"Google hasn't verified this app"*, pilih **Advanced → Go to ... (unsafe) → Allow**).
8. Salin **Web app URL** (berakhiran `/exec`).
9. Buka aplikasi **Rayhan Service Tracker** → klik ikon **Pengaturan Usaha** (roda gigi) → tempel URL tersebut ke kolom **URL Web App Google Apps Script** → klik **Simpan Pengaturan**.
   - Jika Anda sudah memiliki data lokal sebelum menyambungkan Sheets, klik **Kirim Semua Data Lokal ke Sheets** di menu Pengaturan agar data lokal langsung tersalin ke spreadsheet.

## Fitur Utama

- **Input, Edit & Hapus Servis** dengan nomor nota otomatis (`RST-001`, `RST-002`, dst.).
- **Kolom Lengkap**: Nama pelanggan, nomor WhatsApp, jenis barang (*TV LED/CRT, Kipas Angin, Amplifier/Audio, Setrika, Mesin Cuci, Rice Cooker, Blender, Lainnya* — otomatis muncul kolom nama barang kustom saat memilih *Lainnya*), merek/model, gejala kerusakan, estimasi biaya, biaya akhir, catatan teknisi, tanggal masuk, dan status.
- **Ubah Status Cepat**: Langsung dari tabel/kartu (*Antre / Dicek*, *Tunggu Sparepart*, *Selesai*, *Sudah Diambil*).
- **Statistik Otomatis**: Total Servis Aktif, Menunggu Sparepart, dan Selesai Bulan Ini.
- **Pencarian & Filter**: Cari berdasarkan nama pelanggan, jenis barang, merek, no. nota, atau no. WA, lalu filter per status.
- **Cetak Nota Thermal (58 mm / 80 mm)**: Klik tombol ikon printer (**Cetak Nota**) di setiap baris/kartu untuk membuka pratinjau struk yang langsung dimulai dengan judul **NOTA TANDA TERIMA SERVIS** (beserta alamat/WA bengkel jika diisi di Pengaturan), lalu klik **Cetak / Simpan PDF**.
  - *Tips cetak*: Atur **Margins** ke `None`, **Scale** `100%`, dan matikan opsi **Headers and footers**.
- **Backup & Restore JSON**: Gunakan **Export JSON** untuk mengunduh cadangan data, dan **Import JSON** untuk menggabungkan (*Merge*) atau mengganti (*Replace*) data.
