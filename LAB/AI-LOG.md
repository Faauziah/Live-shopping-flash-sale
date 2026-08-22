# AI Log � Live Shopping & Flash Sale
### QA, Load-Test & Dokumentasi � Pertemuan 1

#### Entri 1
- **Konteks**: Membuat baseline catalog-service dengan Express.js.
- **Prompt**: "Buat kode Express.js port 3001 untuk catalog-service dengan endpoint GET /products, GET /products/:id, dan GET /health."
- **Diterima**: Kode Express.js dasar, array produk in-memory, dan listener port 3001.
- **Ditolak & alasan**: AI sempat menyarankan koneksi database MongoDB/Mongoose. Saya HAPUS karena pada Pertemuan 1 data katalog masih menggunakan in-memory array sederhana sesuai instruksi modul.
- **Verifikasi**: `curl.exe http://localhost:3001/health` membalas `{"status":"ok","service":"catalog-service"}` -> **PASSED**.

#### Entri 2
- **Konteks**: Menyusun dokumen arsitektur DDD dan daftar endpoint kritis.
- **Prompt**: "Buat tabel markdown untuk Bounded Context dan Endpoint Kritis tema Live Shopping Flash Sale."
- **Diterima**: Format tabel Bounded Context (Single Data Ownership) dan daftar endpoint kritis.
- **Ditolak & alasan**: AI menyertakan endpoint CRUD lengkap seperti DELETE /products. Saya HAPUS karena fokus utama Flash Sale adalah endpoint perebutan stok (`POST /stock/reserve`).
- **Verifikasi**: Dokumen `docs/ARSITEKTUR.md` dan `docs/ENDPOINTS.md` tersimpan rapi di repositori.

---

### [QA] · Lapisan 1 · Entri 3
- **Konteks**: Membuat `order-service` baru (port 8080) yang menerima `POST /orders` dan mengelola stok Flash Sale secara atomik.
- **Prompt**: "Buat Express.js order-service port 8080 dengan endpoint POST /orders (201 sukses, 400 input salah, 409 stok habis), GET /stock/:id, dan GET /health. Stok awal produk 1 = 100."
- **Diterima**: Struktur dasar Express, validasi input, pengecekan stok, response 201/400/409.
- **Ditolak & alasan**: AI mengusulkan menggunakan `async/await` dengan pembacaan stok terpisah dari penulisan (pola baca-tulis). Saya GANTI dengan operasi sinkron dalam satu blok `if (stock[id] < jumlah)` lalu `stock[id] -= jumlah` tanpa `await` di antaranya — ini yang memastikan tidak ada jeda di antara cek dan potongan stok (mencegah race condition pada level kode).
- **Verifikasi**: `curl -X POST http://localhost:8080/orders -H "Content-Type: application/json" -d "{\"productId\":1,\"qty\":1,\"buyer\":\"uji\"}"` membalas `201`. `curl -X POST http://localhost:8080/orders -d "{\"productId\":1}"` membalas `400`.

### [QA] · Lapisan 1 · Entri 4
- **Konteks**: Membuat `tests/smoke.test.js` menggunakan Node.js built-in test runner.
- **Prompt**: "Buat smoke test Node.js untuk order-service (port 8080) dan catalog-service (port 3001) sesuai openapi.yaml tema Live Shopping: GET /health, POST /orders valid→201, POST /orders tanpa qty→400, GET /products, GET /products/99999→404."
- **Diterima**: Struktur tes dengan `node:test` dan `node:assert/strict`, variabel `BASE` dan `CATALOG` dari environment.
- **Ditolak & alasan**: AI awalnya menggabungkan semua tes dalam satu `BASE` saja. Saya PISAH menjadi `BASE` (order-service) dan `CATALOG` (catalog-service) karena kedua layanan berjalan di port berbeda sesuai arsitektur database-per-service.
- **Verifikasi**: `docker compose up -d --build && BASE=http://localhost:8080 CATALOG=http://localhost:3001 node --test tests/smoke.test.js` → `pass 8, fail 0`.

### [QA] · Lapisan 2 · Entri 5
- **Konteks**: Membuat `tests/rebutan.test.js` untuk membuktikan order-service tidak oversell saat 300 pembeli menyerbu stok 100.
- **Prompt**: "Buat uji rebutan Node.js: 300 permintaan POST /orders bersamaan (Promise.all), stok awal 100. Assert: sisa >= 0, sukses <= 100, sukses + ditolak == 300."
- **Diterima**: Pola `Promise.all(Array.from({ length: PENYERBU }, beli))`, assertion `stok.sisa >= 0` dan `sukses <= STOK`, status 409 sebagai "benar" bukan error.
- **Ditolak & alasan**: AI menyarankan menambahkan `setTimeout` di dalam fungsi `beli()` untuk "mensimulasikan jaringan lambat". Saya TOLAK karena `setTimeout` mengubah kondisi uji dan menyembunyikan race condition asli; uji harus menembak semua permintaan secepat mungkin agar rebutan benar-benar terjadi.
- **Verifikasi**: `BASE=http://localhost:8080 node --test tests/rebutan.test.js` → output `sukses=100 ditolak=200 sisa=0`, uji **LULUS**.
