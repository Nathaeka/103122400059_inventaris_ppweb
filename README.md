# Aplikasi Inventaris Toko — Praktikum Pemrograman Web (Modul 11–14)

Repositori pengerjaan praktikum Pemrograman Web untuk aplikasi **Inventaris Toko** (arsitektur monorepo sederhana berisi backend NestJS dan frontend React).

| Informasi | Detail |
| :--- | :--- |
| **Nama** | Andhika Fikri Ekanatha |
| **NIM** | 103122400059 |
| **Backend (`inventaris-be`)** | NestJS 12 (ESM), Prisma 6.19.3, PostgreSQL, Vitest, oxlint, Google Gemini API |
| **Frontend (`inventaris-fe`)** | React, Vite, TypeScript |
| **Package Manager** | `npm` |

---

## Fitur & Progres Praktikum

### Modul 11: Autentikasi JWT & Keamanan Dasar
- **Manajemen Akun & Hashing**: Penambahan tabel `users` melalui migrasi Prisma dengan penyimpanan kata sandi ter-hash menggunakan `bcrypt` (cost factor 10).
- **Token-Based Auth (JWT)**: Endpoint `POST /auth/register` dan `POST /auth/login` menerbitkan token JWT melalui `@nestjs/jwt` dengan validasi environment *fail-fast* (`JWT_SECRET` wajib terisi di `.env`).
- **Proteksi Resource**: Seluruh endpoint `/categories` dan `/products` dilindungi `JwtAuthGuard` + `JwtStrategy` (termasuk verifikasi keberadaan user di database pada `validate()`).
- **Observabilitas & Pertahanan Dasar**: Pencatatan request melalui `LoggerMiddleware`, security header via `helmet()`, pembatasan origin CORS (`CORS_ORIGIN`), serta rate limiting berbasis `RateLimitGuard` (`10 req/menit` pada `/auth/*`).
- **Integrasi Frontend**: Halaman login/registrasi (`AuthPage.tsx`), penyimpanan sesi di `localStorage` (`auth.ts`), pengiriman header `Authorization: Bearer <token>` otomatis, tombol Logout, serta penanganan respons `401` dan `429`.

**Kredensial Uji (Asprak):**
- **Email:** `budi@example.com`
- **Password:** `rahasia123`  
*(Apabila database masih kosong, akun dapat langsung dibuat lewat menu **Daftar** di halaman login atau request `#9` di `inventaris-be/test.http`.)*

---

### Modul 12: Automated Testing & Optimisasi Performa
Pengujian otomatis dan optimisasi query pada backend telah diverifikasi dengan hasil berikut:

| Pemeriksaan | Perintah | Hasil |
| :--- | :--- | :--- |
| **Unit Test** | `npm test` | `5 test files passed, 37 tests passed` |
| **E2E Test** | `npm run test:e2e` | `2 test files passed, 32 tests passed` (PostgreSQL) |
| **Code Coverage** | `npm run test:cov` | `100%` statement coverage pada `AuthService`, `CategoriesService`, dan `ProductsService` |
| **Static Analysis** | `npm run lint` | `oxlint --type-aware` — `0 warnings, 0 errors` |
| **Type Check** | `npx tsc --noEmit` | `0 errors` |

**Ringkasan Optimisasi Database & Query:**
- **Filter di Database**: Kondisi `lowStock` dipindahkan dari JavaScript ke SQL (`stock <= minStock` menggunakan `prisma.product.fields.minStock`).
- **Pagination**: Penambahan parameter `skip` dan `take` pada `GET /products` dengan validasi DTO (`default: 20`, batas atas keras `max: 100`).
- **Indexing**: Penambahan index `products_categoryId_idx` dan `products_createdAt_idx` melalui migrasi Prisma `add_product_indexes`.
- **Query Logging (Opsional)**: Dukungan cetak SQL dengan variabel lingkungan `PRISMA_LOG_QUERY=true`.

---

### Modul 13: Integrasi AI (Google Gemini)
- **Endpoint Backend**: `POST /ai/parse-product` (dilindungi `JwtAuthGuard`), memanggil Google Gemini REST API (`x-goog-api-key`) dengan model `gemini-4-hydrogen` dan output terstruktur `application/json`.
- **Normalisasi & Cocokkan Kategori**: `AiService` memvalidasi output JSON secara ketat dan mencocokkan `categoryId` terhadap daftar kategori yang ada di database.
- **UI Human-in-the-Loop**: Komponen `AiProductComposer.tsx` di frontend mengubah deskripsi bahasa natural menjadi draf form produk yang dapat ditinjau pengguna sebelum disimpan.

---

### Modul 14: Deployment Produksi (Vercel + Neon)
- **Frontend (Vercel):** https://inventaris-ppweb-fe.vercel.app
- **Backend (Vercel):** https://inventaris-ppweb.vercel.app
- **Database (Neon):** PostgreSQL 16 Cloud (AWS Singapore)
- **Konfigurasi Produksi:** Entrypoint serverless ESM (`inventaris-be/api/index.mjs`), `binaryTargets = ["native", "rhel-openssl-3.0.x"]` pada Prisma, serta SPA rewrite pada `inventaris-fe/vercel.json`.

---

## Panduan Menjalankan Secara Lokal

### Prasyarat
- Node.js LTS 20+ dan `npm`
- PostgreSQL aktif dengan database `inventaris`

### 1. Menjalankan Backend (`inventaris-be`)
```powershell
cd inventaris-be
npm install
```

Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database dan JWT:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/inventaris?schema=public"
DIRECT_URL="postgresql://USER:PASSWORD@localhost:5432/inventaris?schema=public"
JWT_SECRET="isi-dengan-string-acak-panjang"
JWT_EXPIRES_IN="1d"
CORS_ORIGIN="http://localhost:5173"
GEMINI_API_KEY="isi-dengan-gemini-api-key-anda"
GEMINI_MODEL="gemini-4-hydrogen"
```

Terapkan migrasi database, generate Prisma Client, lalu jalankan server development:
```powershell
npx prisma migrate deploy
npx prisma generate
npm run start:dev
```
API berjalan di `http://localhost:3001`.

### 2. Menjalankan Frontend (`inventaris-fe`)
Buka terminal baru:
```powershell
cd inventaris-fe
npm install
npm run dev
```
Aplikasi web berjalan di `http://localhost:5173`.

---

## Daftar Skrip Pengujian & Build

```powershell
# Di dalam folder inventaris-be
npm test            # Menjalankan unit test (Vitest)
npm run test:cov    # Menjalankan unit test beserta laporan coverage V8
npm run test:e2e    # Menjalankan E2E test (Supertest + PostgreSQL)
npm run lint        # Memeriksa kode dengan oxlint
npm run build       # Kompilasi produksi NestJS

# Di dalam folder inventaris-fe
npm run lint        # Memeriksa kode dengan ESLint
npm run build       # Type-check dan build produksi Vite
```
