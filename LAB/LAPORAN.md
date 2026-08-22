# Laporan Proyek Terpadu — Squad [nama] · Tema Live Shopping & Flash Sale 📺

## 1. Ringkasan Produk
Sistem e-commerce Live Shopping Flash Sale yang memungkinkan pengguna membeli produk dengan harga diskon dalam waktu terbatas. Sumber daya rebutan inti adalah **stok produk flash sale** yang diperebutkan ratusan pembeli secara bersamaan. Sistem dirancang dengan dua layanan utama: `catalog-service` (katalog produk) dan `order-service` (pemesanan + manajemen stok atomik), yang diorkestrasikan dengan Docker Compose.

---

## 2. Lapisan 1 — Microservices

### Daftar Layanan & Tanggung Jawab

| Layanan | Port | Tanggung Jawab | Database |
|---|---|---|---|
| `catalog-service` | 3001 | Menyimpan & menyajikan katalog produk flash sale | In-memory array |
| `order-service` | 8080 | Menerima pesanan & mengelola stok secara atomik | In-memory map |

### Endpoint Kritis

| Method | Path | Layanan | Keterangan |
|---|---|---|---|
| `GET` | `/health` | keduanya | Health check |
| `GET` | `/products` | catalog | Daftar produk flash sale |
| `GET` | `/products/:id` | catalog | Detail satu produk |
| `POST` | `/orders` | order | **ENDPOINT REBUTAN** — buat pesanan & potong stok |
| `GET` | `/stock/:id` | order | Sisa stok produk |

### Artefak
- Kontrak API: [openapi.yaml](./openapi.yaml)
- Orkestrasi: [docker-compose.yml](./docker-compose.yml)

> Hasil `BASE=http://localhost:8080 CATALOG=http://localhost:3001 node --test tests/smoke.test.js`:
> ```
> ✔ GET /health order-service membalas ok
> ✔ POST /orders yang sah → 201
> ✔ POST /orders tanpa qty → 400
> ✔ POST /orders tanpa productId → 400
> ✔ GET /health catalog-service membalas ok
> ✔ GET /products mengembalikan daftar produk
> ✔ GET /products/:id yang ada → 200
> ✔ GET /products/:id yang tidak ada → 404
> ℹ tests 8  ℹ pass 8  ℹ fail 0
> ```

---

## 3. Lapisan 2 — Scalable

### Titik Macet yang Ditemukan (Baseline)
> _Isi setelah menjalankan `npx autocannon` terhadap `POST /orders`_

- Throughput baseline: **___ req/s**
- p95 baseline: **___ ms**
- Error rate baseline: **___ %**

### Perbaikan yang Dilakukan

1. **UPDATE atomik stok** — mengganti pola baca-lalu-tulis (race condition) dengan operasi cek-dan-kurangi sinkron dalam satu blok kode
2. *(tambahkan perbaikan berikutnya)*

### Tabel Sebelum → Sesudah

| Perubahan | Perintah (identik) | p95 | Throughput | Error |
|---|---|---|---|---|
| baseline | `npx autocannon -c 200 -a 3000 -m POST -b '{"productId":1,"qty":1}' http://localhost:8080/orders` | ___ ms | ___ req/s | ___% |
| + UPDATE atomik | *(sama persis)* | ___ ms | ___ req/s | ___% |

### Bukti Rebutan Tidak Jebol
> Hasil `BASE=http://localhost:8080 node --test tests/rebutan.test.js`:

```
sukses=99 ditolak=201 sisa=0
✔ stok 100 diserbu 300 tak boleh oversell (740.6901ms)
ℹ tests 1  ℹ pass 1  ℹ fail 0
```

> Catatan: `sukses=99` (bukan 100) karena 1 unit sudah terjual saat smoke test sebelumnya. `sisa=0` dan `sukses ≤ 100` — tidak ada oversell.

---

## 4. Lapisan 3 — Mobile

- Layar utama: *(deskripsi singkat)*
- Kemampuan offline: *(deskripsi)*
- APK: *(tautan)*
- Demo ujung-ke-ujung: *(tautan rekaman)*

---

## 5. Pelajaran & Pembagian Peran

### Apa yang Berubah dari Rencana
- *(contoh: awalnya berencana menggunakan MongoDB, diganti in-memory untuk mempercepat Lapisan 1)*

### Kontribusi Tiap Peran

| Peran | Nama | Kontribusi |
|---|---|---|
| Arsitek | | Desain DDD, openapi.yaml, bounded context |
| Backend | | Implementasi catalog-service & order-service |
| DevOps | | Docker, docker-compose, CI |
| Data | | Logika stok atomik, uji rebutan |
| QA | | smoke.test.js, rebutan.test.js, AI-LOG.md, laporan |

---

## 6. Lampiran

### Perintah Uji (Dapat Diulang)

```bash
# Jalankan semua layanan
docker compose up -d --build

# Smoke test (Lapisan 1)
BASE=http://localhost:8080 CATALOG=http://localhost:3001 node --test tests/

# Load test baseline (Lapisan 2)
npx autocannon -c 200 -a 3000 -m POST \
  -H "Content-Type: application/json" \
  -b '{"productId":1,"qty":1,"buyer":"loadtest"}' \
  http://localhost:8080/orders

# Uji rebutan (Lapisan 2)
BASE=http://localhost:8080 node --test tests/rebutan.test.js
```

### Spesifikasi Mesin Uji

```
OS   : *(output `systeminfo | findstr /C:"OS"`)
CPU  : *(output `nproc` atau jumlah core)*
RAM  : *(output `systeminfo | findstr /C:"Total Physical Memory"`)*
Node : *(output `node --version`)*
```
