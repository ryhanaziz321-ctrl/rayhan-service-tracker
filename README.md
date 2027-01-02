# Rayhan Service Tracker

Aplikasi web pencatatan servis elektronik rumah tangga milik **Rayhan Service Elektronik Rumah Tangga**, hadir dengan tema mode gelap ungu (*Keqing Electro Palette*), **Mode Pengunjung (Publik)** & **Mode Pemilik (Terproteksi Password)** dalam satu repository, cetak nota thermal **58 mm / 80 mm**, serta sinkronisasi **Google Sheets** antar perangkat (PC & HP) melalui Google Apps Script.

## Isi Folder

- `index.html` — Struktur halaman utama (Mode Pengunjung & Mode Pemilik) serta modal login pemilik, tambah/edit servis, pratinjau nota thermal, pengaturan usaha, konfirmasi, dan impor JSON.
- `styles.css` — Desain mode gelap (*dark mode*) bernuansa ungu-gelap pekat (`#0f0c18` / `#191426` / aksen `#a78bfa`), responsif untuk PC & HP, serta aturan cetak struk thermal **58 mm / 80 mm**.
- `app.js` — Logika Mode Pengunjung/Pemilik, penyimpanan `localStorage` (fallback/offline), sinkronisasi Google Sheets (`GET`/`POST`), nomor nota otomatis (`RST-001`), statistik, filter/pencarian, serta backup/restore JSON.
- `Code.gs` — Kode Google Apps Script Web App API yang diamankan dengan `ADMIN_PASSWORD` untuk memfilter data publik vs admin pada `doGet` dan memvalidasi kunci pada `doPost`.

## Mode Pengunjung vs Mode Pemilik

- **Mode Pengunjung (Default):**
  - Hanya menampilkan daftar servis yang berstatus **Selesai** dan **Sudah Diambil**.
  - Hanya menampilkan kolom **Perangkat / Merek**, **Kerusakan**, dan **Status** (nama pelanggan, nomor WA, biaya, catatan internal, no. nota, dan seluruh tombol aksi/pengaturan disembunyikan).
  - Pengunjung tetap dapat menggunakan kolom pencarian berdasarkan nama barang, merek, atau jenis kerusakan.
- **Mode Pemilik (Ikon Gembok di Pojok Kanan Atas):**
  - Klik ikon gembok, lalu masukkan password/PIN pemilik (default: `rayhan123`, wajib diubah di `Code.gs` pada variabel `ADMIN_PASSWORD` sebelum deploy).
  - Membuka akses penuh: seluruh data servis, ringkasan statistik, filter status, tambah/edit/hapus servis, cetak nota thermal, pengaturan usaha, Export/Import JSON, dan tombol kunci kembali.

## Panduan Sinkronisasi Google Sheets (`Code.gs`)

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misalnya: `Rayhan Service Tracker`).
2. Klik menu **Extensions → Apps Script**.
3. Hapus kode bawaan (`function myFunction() {}`), lalu salin dan tempel seluruh isi file `Code.gs` ke editor Apps Script.
4. **Ubah nilai `const ADMIN_PASSWORD = 'rayhan123';`** di baris paling atas `Code.gs` menjadi password rahasia Anda sendiri, lalu simpan (`Ctrl+S`).
5. Klik tombol **Deploy → New deployment**.
6. Pada bagian *Select type* (ikon gerigi), pilih **Web app**.
7. Atur:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
8. Klik **Deploy**, lalu klik **Authorize access** dan izinkan akses akun Google Anda (jika muncul peringatan *"Google hasn't verified this app"*, pilih **Advanced → Go to ... (unsafe) → Allow**).
9. Salin **Web app URL** (berakhiran `/exec`).
10. Buka aplikasi **Rayhan Service Tracker** → klik ikon **Gembok** di pojok kanan atas untuk masuk **Mode Pemilik** → klik ikon **Pengaturan Usaha** (roda gigi) → tempel URL tersebut ke kolom **URL Web App Google Apps Script** → klik **Simpan Pengaturan**.
    - Jika Anda sudah memiliki data lokal sebelum menyambungkan Sheets, klik **Kirim Semua Data Lokal ke Sheets** di menu Pengaturan agar data lokal langsung tersalin ke spreadsheet.

## Tips Cetak Nota Thermal (58 mm / 80 mm)

- Klik tombol ikon printer (**Cetak Nota**) di setiap baris/kartu pada Mode Pemilik.
- Pilih ukuran kertas **58 mm** atau **80 mm**, lalu klik **Cetak / Simpan PDF**.
- Atur **Margins** ke `None`, **Scale** `100%`, dan matikan opsi **Headers and footers**.
