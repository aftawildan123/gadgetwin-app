# GadgetWin — Used Smartphone Inventory, Cashbook & Auto-Post PWA

![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?logo=firebase&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Mobile_Ready-4A0E17)

**GadgetWin** adalah aplikasi web progresif (**PWA**) responsif untuk operasional bisnis jual-beli smartphone bekas. Dirancang nyaman dipakai di **Android, iPad, dan Desktop** dengan dukungan **Dual-Theme (Terang Putih–Maroon & Gelap–Hijau Lime)**, sinkronisasi real-time Firebase Firestore, generator bingkai foto promosi otomatis (HTML5 Canvas 1080×1080px), serta integrasi auto-post Instagram & salin cepat Facebook Marketplace.

---

## Fitur Utama

### 1. Dashboard Penjualan & Kas (`/`)
- **4 Kartu KPI Interaktif** (*viewport count-up animation* + `tabular-nums`): Saldo Kas Saat Ini (otomatis `MASUK - KELUAR` tanpa hitung ganda Modal Awal), Nilai Modal Stok Ready (dengan *live pulse dot*), Total Omset & Margin, serta Laba Bersih (Operasional Normal & Aktual bila ada unit `LOST`).
- **Filter Periode:** `Semua Waktu`, `Per Bulan`, dan `Per Tahun`.
- **Analitik Visual (Recharts):**
  - Grafik Penjualan Bulanan (`Jan–Des`) dual-bar (Omset vs Laba Bersih) dengan *custom glass tooltip*.
  - Donut Porsi Laba per Kelas Modal (`≤ Rp 5 Jt`, `Rp 5–8 Jt`, `> Rp 8 Jt`) dengan proteksi edge-case untuk data `0` atau rugi.
  - Kartu Segmen ROI Tertinggi & perbandingan efisiensi modal (`Kelas Modal` vs `iOS vs Android`).
- **Ringkasan Posisi Kas & Penjualan Terakhir** dalam layout vertikal ringkas.

### 2. Manajemen Stok HP (`/stok`)
- Pencarian cepat (`Kode ID`, tipe HP, IMEI, catatan), tab status (`Semua`, `Ready`, `Terjual`, `Hilang/Rusak`), filter OS (`iOS` / `Android`), serta toggle **`Mode Kartu`** | **`Mode Tabel`**.
- **Gesture Mobile Native:**
  - *Pull-to-Refresh* untuk sinkronisasi ulang Firestore.
  - *Swipe Action* pada kartu stok di layar sentuh: geser kanan untuk **Upload IG** / **Salin SOLD OUT**, geser kiri untuk **Tandai Terjual**.
- **Lightbox Layar Penuh:** Ketuk foto unit untuk melihat dan menggeser galeri foto.
- **Modal Tandai Terjual (2 Step):** Mencatat kas masuk otomatis ke Buku Kas, efek confetti untuk transaksi berlaba positif, dan langsung menghasilkan caption `❌❌❌ SOLD OUT ❌❌❌`.
- **Modal Tandai Hilang / Rusak (`LOST`):** Mencatat kerugian non-operasional tanpa merusak perhitungan margin penjualan normal.
- **Export Excel (`.xlsx`):** Mengunduh laporan 3 sheet rapi (`Dashboard`, `Stok & Penjualan`, dan `Buku Kas`).

### 3. Tambah / Edit Stok & Auto-Post Studio (`/tambah`)
- Form dinamis untuk perangkat **iOS / iPhone** (Sinyal, Battery Health, 3uTools, Face ID, True Tone) dan **Android** (RAM, Garansi, Layar, Fingerprint/NFC).
- Multi-upload foto hingga 10 gambar ke **Cloudinary (Unsigned Upload)** + kalkulator estimasi laba dinamis (hijau/amber/merah) + pencatatan kas keluar otomatis ke Buku Kas.
- **HTML5 Canvas Frame Generator (`1080×1080px`):** Menggabungkan foto cover utama (*center-crop*), template bingkai PNG transparan (`public/frame-gadgetwin.png`), serta pita nama HP, storage, status, dan harga otomatis.
- **Auto-Caption Generator:** Tab terpisah untuk **Instagram** (dengan hashtag otomatis iOS/Android) dan **Facebook** (tanpa hashtag), otomatis menyembunyikan baris minus bila kosong.
- **Alur Simpan Aman:** Setelah menekan `Simpan Stok`, muncul modal konfirmasi untuk **Upload ke IG Sekarang** (`/api/instagram/publish` Meta Graph API v21.0 + fallback mode preview), **Unduh Foto + Salin Caption**, atau **Nanti Saja**.

### 4. Buku Kas (`/kas`)
- Ringkasan real-time `Saldo Kas Saat Ini`, `Total Kas Masuk`, `Total Kas Keluar`, dan `Utang Modal Aktif`.
- Pencatatan transaksi kas non-HP (`Operasional`, `Utang Modal`, `Bayar Utang`, `Tambahan Modal`, `Aset`, `Prive`).
- Tabel mutasi lengkap dengan perhitungan **Saldo Berjalan** kronologis + filter bulan, jenis, dan Export Excel.

### 5. Dual-Theme & Navigasi Adaptif
- **Mode Terang (Putih–Maroon):** `Bricolage Grotesque` + `Instrument Sans`.
- **Mode Gelap (Gelap–Hijau Lime):** `Manrope`.
- Anti-FOUC (*no flash on reload*), sinkronisasi status bar PWA (`theme-color`), dan **Collapsible Sidebar Rail** untuk iPad/Tablet & Desktop (ketuk logo **GW** untuk memperkecil/memperluas).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Sonner, Lucide React, Canvas Confetti
- **Chart & Excel:** Recharts, SheetJS (`xlsx`, lazy-loaded)
- **Database & Auth:** Firebase Auth (Google Sign-In) & Cloud Firestore
- **Media Storage:** Cloudinary (Unsigned Upload)
- **Auto-Post API:** Next.js Route Handler (`/api/instagram/publish`) untuk Meta Graph API v21.0

---

## Struktur Database Firestore

1. **`units`** — Data stok, spesifikasi iOS/Android, foto Cloudinary, harga modal/servis/jual, status (`READY | SOLD | LOST`), dan metadata posting IG.
2. **`cash_flows`** — Mutasi kas masuk/keluar (`MODAL_AWAL`, `TAMBAHAN_MODAL`, `UTANG_MODAL`, `BAYAR_UTANG`, `BELI_STOK`, `JUAL_STOK`, `OPERASIONAL`, `ASET`, `PRIVE`).
3. **`settings`** — Konfigurasi toko (nomor WhatsApp, lokasi COD, dan catatan footer).

### Rekomendasi Firestore Security Rules (Single-User Admin)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email == "EMAIL_ADMIN_ANDA@gmail.com";
    }
  }
}
```

---

## Instalasi & Menjalankan Lokal

1. **Clone repository & install dependensi:**
   ```bash
   git clone https://github.com/aftawildan123/gadgetwin-app.git
   cd gadgetwin-app
   npm install
   ```

2. **Konfigurasi Environment Variables:**
   Salin `.env.example` menjadi `.env.local` lalu isi kredensial Anda:
   ```env
   # Firebase Client SDK
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=

   # Cloudinary (Unsigned Upload Preset)
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=

   # Opsional: Meta Graph API (jika kosong, berjalan di mode preview aman)
   IG_USER_ID=
   META_ACCESS_TOKEN=
   ```
   > Jika `NEXT_PUBLIC_FIREBASE_*` dikosongkan, aplikasi otomatis berjalan dalam **Mode Demo Lokal** menggunakan `localStorage`.

3. **Jalankan aplikasi:**
   ```bash
   # Mode development (disarankan dengan Turbopack)
   npm run dev -- --turbopack

   # Atau mode produksi lokal (perpindahan halaman instan)
   npm run build
   npm run start
   ```

---

## Migrasi Data Excel Lama (CLI Seed)

Untuk mengimpor data stok & buku kas awal dari Excel (`.xlsx`) ke Firestore sekali jalan:

1. Letakkan file kunci Firebase Admin di `./serviceAccountKey.json` (sudah di-ignore di `.gitignore`).
2. Letakkan file Excel di `./seed-data/laporan-penjualan.xlsx` (sudah di-ignore di `.gitignore`).
3. Jalankan:
   ```bash
   npm run seed
   ```
Skrip (`scripts/seed-excel.ts`) otomatis menormalisasi huruf `MASUK`/`KELUAR`, mendeteksi kategori `ios`/`android`, menandai unit `Terjual` dengan harga `0` sebagai `LOST`, mengklasifikasikan kategori Buku Kas, dan menggunakan `set(..., { merge: true })` agar aman dari duplikasi.

---

## Deploy ke Vercel

1. Import repository ini ke [Vercel](https://vercel.com).
2. Masukkan seluruh variabel dari `.env.local` ke **Project Settings → Environment Variables**.
3. Deploy — setiap `git push` ke branch `main` akan otomatis membangun versi terbaru.
