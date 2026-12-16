# StokKu — Aplikasi Web Manajemen Stok Penjual Online (MVP)

**Digital Entrepreneurship Product Development — Universitas Ciputra Online Learning (2026)**  
**Pengembang:** Rasita Kristi Ulliyani (`0706012414016`)

## Tentang Aplikasi
**StokKu** adalah aplikasi web manajemen stok ringan berbasis browser (laptop & HP tanpa instalasi) yang dirancang untuk membantu pemilik toko online skala kecil–menengah memantau stok aktual secara akurat, mencatat pesanan multi-kanal dengan pemotongan stok otomatis, menerima peringatan restock proaktif, dan membaca laporan penjualan harian.

## Akun Demo Siap Pakai
- **Email:** `rina@email.com`
- **Kata sandi:** `password123`
- **Katalog Contoh:** Toko PlayWithJesus (6 produk siap uji)

## Ringkasan Penyelesaian Sprint (2 Sprint × 1 Minggu)

### Sprint 1 — Fondasi Autentikasi, Produk & Transaksi Inti (38 Jam)
- [x] **US001 (`T1.1`, `T1.2`):** Halaman Login & Daftar gratis 4 isian, autentikasi sesi, serta tombol **Keluar** berikon pintu di sidebar (Revisi UT R4).
- [x] **US002 (`T2.1`, `T2.2`):** Halaman Daftar Produk, pencarian cepat, chip status aksesibel (`• Aman`, `• Menipis`, `• Habis`), kotak keterangan `*Min` (Revisi UT R3), serta modal CRUD produk dengan generator SKU otomatis.
- [x] **US003 (`T3.1`, `T3.2`):** Halaman Catat Pesanan lintas kanal (`WhatsApp`, `Instagram`, `Shopee`, `Lainnya`), pemotongan stok otomatis, validasi galat real-time anti-stok minus, dan notifikasi toast 4 detik.
- [x] **US004 (`T4.1`):** Modal Pop-up Peringatan Stok kritis dengan aksi cepat `RESTOK` dan `ABAIKAN`.

### Sprint 2 — Dashboard, Mutasi Stok, Laporan & Responsivitas Mobile (44 Jam)
- [x] **US005 (`T5.1`, `T5.2`):** Halaman Dashboard lengkap dengan panel Perlu restock, chip sisa stok pada *Barang terlaris* (Revisi UT R1), dan kartu *Pesanan hari ini* (Revisi UT R2).
- [x] **US006 (`T6.1`, `T6.2`):** Halaman Stok Masuk / Keluar dengan 3 mode (`MASUK`, `KELUAR`, `SESUAIKAN`), pratinjau kalkulasi stok baru, dan *Riwayat terbaru*.
- [x] **US007 (`T7.1`, `T7.2`):** Halaman Laporan Penjualan (filter 7/30 hari, grafik batang harian dengan sorotan emas pada hari tersibuk, daftar *Terlaris* vs *Kurang laku*, kotak *Saran*, dan ekspor **Unduh CSV**).
- [x] **US008 (`T8.1`, `T8.2`):** Tampilan web responsif mobile (`≤ 768px`, navigasi bawah 5 ikon, kartu produk mobile) dan pengujian akhir end-to-end.

## Cara Menjalankan
1. Buka file `index.html` langsung di browser (Chrome/Safari/Edge), **atau**
2. Aktifkan **GitHub Pages** pada menu *Settings → Pages → Branch: main (/root)* untuk mencoba secara online dari laptop maupun HP.
