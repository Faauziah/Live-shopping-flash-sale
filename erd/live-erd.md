# ERD — `live-service` (`live_db`)

> **Status Dokumen:** Rancangan ERD (bukan implementasi SQL)
> **Versi:** 1.0
> **Terakhir Diperbarui:** Agustus 2026
> **Pemilik Database:** `live-service`

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Data Ownership](#2-data-ownership)
3. [Diagram ERD](#3-diagram-erd)
4. [Deskripsi Tabel dan Kolom](#4-deskripsi-tabel-dan-kolom)
   - [live\_sessions](#41-tabel-live_sessions)
   - [featured\_products](#42-tabel-featured_products)
   - [flash\_sales](#43-tabel-flash_sales)
5. [Relationship Explanation](#5-relationship-explanation)
6. [Validasi Flash Sale Aktif](#6-validasi-flash-sale-aktif)
7. [Siklus Hidup Sesi Live dan Flash Sale](#7-siklus-hidup-sesi-live-dan-flash-sale)
8. [Design Notes](#8-design-notes)

---

## 1. Gambaran Umum

`live_db` adalah database yang secara eksklusif dimiliki oleh `live-service`. Database ini menyimpan seluruh data yang berkaitan dengan sesi siaran langsung (live session), produk yang sedang ditampilkan dalam siaran (featured product), serta data flash sale yang berlaku selama sesi berlangsung.

`live-service` adalah service yang paling dekat dengan konteks real-time dalam sistem ini. Ia bertanggung jawab untuk menjawab pertanyaan seperti: *"Apakah ada sesi live yang sedang berlangsung?"*, *"Produk apa yang sedang ditampilkan sekarang?"*, dan *"Apakah flash sale untuk produk X masih aktif?"*

**Prinsip utama:**

- `live-service` **tidak memiliki** data produk (nama, harga normal), stok, maupun pesanan.
- Referensi ke produk (`product_id`) disimpan sebagai UUID biasa — **bukan foreign key lintas database**.
- `live-service` **tidak boleh mengubah stok** dan **tidak boleh membuat pesanan**. Ia hanya mempublikasikan event dan menyediakan data flash sale untuk dikonsumsi oleh service lain.
- Tidak ada service lain yang diizinkan mengakses `live_db` secara langsung.

---

## 2. Data Ownership

| Data | Pemilik | Keterangan |
|------|---------|-----------|
| `live_sessions` | `live-service` | Sesi siaran langsung beserta status dan periode waktunya |
| `featured_products` | `live-service` | Catatan produk yang ditampilkan dalam sesi live |
| `flash_sales` | `live-service` | Data flash sale: harga promo, waktu berlaku, dan status |
| `FlashSalePrice` | `live-service` | Disimpan sebagai kolom `flash_price` dalam tabel `flash_sales` |

**Data yang BUKAN milik `live-service`:**

| Data | Pemilik Sebenarnya |
|------|-------------------|
| Informasi produk (nama, harga normal, kategori) | `catalog-service` |
| Stok produk dan reservasi | `stock-service` |
| Pesanan pengguna | `order-service` |

**Referensi lintas service di `live_db`:**

| Kolom | Merujuk ke | Tipe Referensi |
|-------|-----------|----------------|
| `featured_products.product_id` | `products.id` di `catalog_db` | UUID reference (bukan FK database) |
| `flash_sales.product_id` | `products.id` di `catalog_db` | UUID reference (bukan FK database) |

---

## 3. Diagram ERD

```mermaid
erDiagram
    live_sessions {
        UUID        id              PK  "Identifikasi unik sesi live"
        VARCHAR     seller_id       "Referensi ke akun penjual (bukan FK DB)"
        VARCHAR     title           "Judul siaran live"
        TEXT        description     "Deskripsi atau agenda siaran"
        VARCHAR     status          "Status sesi: SCHEDULED, ACTIVE, PAUSED, ENDED"
        TIMESTAMP   started_at      "Waktu sesi mulai disiarkan, nullable"
        TIMESTAMP   ended_at        "Waktu sesi berakhir, nullable"
        TIMESTAMP   created_at      "Waktu baris data dibuat"
        TIMESTAMP   updated_at      "Waktu baris data terakhir diperbarui"
    }

    featured_products {
        UUID        id              PK  "Identifikasi unik baris featured product"
        UUID        session_id      FK  "Referensi ke live_sessions.id (FK internal)"
        UUID        product_id      "Referensi ke produk di catalog-service (bukan FK DB)"
        INT         display_order   "Urutan tampil produk dalam sesi live"
        TIMESTAMP   featured_at     "Waktu produk mulai ditampilkan ke layar"
        TIMESTAMP   unfeatured_at   "Waktu produk tidak lagi ditampilkan, nullable"
        TIMESTAMP   created_at      "Waktu baris data dibuat"
    }

    flash_sales {
        UUID        id              PK  "Identifikasi unik flash sale"
        UUID        session_id      FK  "Referensi ke live_sessions.id (FK internal)"
        UUID        product_id      "Referensi ke produk di catalog-service (bukan FK DB)"
        DECIMAL     flash_price     "Harga flash sale yang berlaku selama periode aktif"
        VARCHAR     status          "Status flash sale: SCHEDULED, ACTIVE, ENDED, CANCELLED"
        TIMESTAMP   starts_at       "Waktu flash sale mulai berlaku"
        TIMESTAMP   ends_at         "Waktu flash sale berakhir"
        TIMESTAMP   created_at      "Waktu flash sale dibuat"
        TIMESTAMP   updated_at      "Waktu data flash sale terakhir diperbarui"
    }

    live_sessions ||--o{ featured_products : "menampilkan"
    live_sessions ||--o{ flash_sales       : "mengadakan"
    featured_products }o--|| flash_sales   : "dapat memiliki"
```

---

## 4. Deskripsi Tabel dan Kolom

### 4.1 Tabel `live_sessions`

**Deskripsi:**
Menyimpan satu baris data untuk setiap sesi siaran langsung yang dibuat oleh penjual. Satu sesi live merepresentasikan satu episode siaran dari awal hingga akhir. Selama sesi berlangsung (`status = ACTIVE`), penjual dapat menampilkan produk dan mengaktifkan flash sale.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap sesi live. Dibangkitkan otomatis. Nilai ini digunakan sebagai referensi oleh `featured_products` dan `flash_sales`. |
| `seller_id` | `VARCHAR(100)` | `NOT NULL` | Referensi ke akun penjual yang menjalankan siaran. Manajemen akun penjual berada di luar scope `live-service`. Disimpan untuk keperluan filter dan audit. **Bukan FK database.** |
| `title` | `VARCHAR(255)` | `NOT NULL` | Judul siaran yang ditampilkan kepada penonton. Contoh: `"Flash Sale Elektronik Akhir Tahun"`. |
| `description` | `TEXT` | `NULLABLE` | Deskripsi atau agenda siaran. Bersifat opsional. |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'SCHEDULED'` | Status sesi live saat ini. Nilai yang diizinkan: `SCHEDULED`, `ACTIVE`, `PAUSED`, `ENDED`. |
| `started_at` | `TIMESTAMP` | `NULLABLE` | Waktu siaran benar-benar dimulai (sesi berpindah ke `ACTIVE`). Bernilai `NULL` sebelum siaran dimulai. |
| `ended_at` | `TIMESTAMP` | `NULLABLE` | Waktu siaran berakhir (sesi berpindah ke `ENDED`). Bernilai `NULL` selama sesi masih berlangsung. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris data pertama kali dibuat, biasanya saat penjual menjadwalkan siaran. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris data terakhir diperbarui. Diperbarui otomatis setiap ada perubahan status atau informasi sesi. |

**Nilai yang Valid untuk Kolom `status`:**

| Nilai | Deskripsi | Transisi Selanjutnya |
|-------|-----------|---------------------|
| `SCHEDULED` | Sesi dijadwalkan, belum dimulai | → `ACTIVE` |
| `ACTIVE` | Siaran sedang berlangsung | → `PAUSED` atau → `ENDED` |
| `PAUSED` | Siaran dijeda sementara | → `ACTIVE` atau → `ENDED` |
| `ENDED` | Siaran telah berakhir | *(status akhir)* |

---

### 4.2 Tabel `featured_products`

**Deskripsi:**
Menyimpan catatan produk yang ditampilkan oleh penjual selama sesi live berlangsung. Setiap kali penjual mengangkat sebuah produk ke layar, satu baris baru ditambahkan ke tabel ini. Tabel ini juga mencatat kapan produk tersebut tidak lagi ditampilkan, sehingga riwayat tampilan produk selama satu sesi dapat direkonstruksi.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap baris featured product. Dibangkitkan otomatis. |
| `session_id` | `UUID` | `FK → live_sessions.id`, `NOT NULL` | Referensi ke sesi live tempat produk ini ditampilkan. **FK internal yang valid** dalam `live_db`. |
| `product_id` | `UUID` | `NOT NULL` | Referensi ke produk di `catalog-service`. Disimpan sebagai UUID biasa karena `catalog_db` berada di service berbeda. **Bukan FK database.** |
| `display_order` | `INT` | `NOT NULL`, `DEFAULT 1` | Urutan tampil produk dalam antrian sesi live. Berguna untuk mengatur urutan tampilan produk yang telah direncanakan sebelum siaran. |
| `featured_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu produk mulai ditampilkan ke layar oleh penjual. |
| `unfeatured_at` | `TIMESTAMP` | `NULLABLE` | Waktu produk tidak lagi menjadi fokus tampilan. Bernilai `NULL` jika produk masih sedang ditampilkan. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris data dibuat. |

---

### 4.3 Tabel `flash_sales`

**Deskripsi:**
Menyimpan data flash sale yang diaktifkan penjual selama sesi live. Setiap flash sale berlaku untuk satu produk tertentu dalam satu sesi tertentu, dengan harga khusus yang hanya berlaku selama periode `starts_at` hingga `ends_at`. Tabel ini adalah sumber utama untuk validasi apakah flash sale sedang aktif dan berapa harganya.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap flash sale. Dibangkitkan otomatis. |
| `session_id` | `UUID` | `FK → live_sessions.id`, `NOT NULL` | Referensi ke sesi live tempat flash sale ini diselenggarakan. **FK internal yang valid** dalam `live_db`. |
| `product_id` | `UUID` | `NOT NULL` | Referensi ke produk yang dikenai harga flash sale. **Bukan FK database.** Disimpan sebagai UUID untuk memudahkan query validasi berdasarkan produk. |
| `flash_price` | `DECIMAL(15,2)` | `NOT NULL`, `CHECK > 0` | Harga flash sale yang berlaku selama periode aktif. Harus lebih kecil dari harga normal (validasi ini dilakukan di lapisan aplikasi). |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'SCHEDULED'` | Status flash sale saat ini. Nilai yang diizinkan: `SCHEDULED`, `ACTIVE`, `ENDED`, `CANCELLED`. |
| `starts_at` | `TIMESTAMP` | `NOT NULL` | Waktu flash sale mulai berlaku. Setelah melewati waktu ini dan status adalah `ACTIVE`, harga `flash_price` berlaku untuk produk tersebut. |
| `ends_at` | `TIMESTAMP` | `NOT NULL` | Waktu flash sale berakhir. Setelah melewati waktu ini, harga kembali ke harga normal. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu flash sale pertama kali dibuat. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu data flash sale terakhir diperbarui. |

**Nilai yang Valid untuk Kolom `status`:**

| Nilai | Deskripsi | Transisi Selanjutnya |
|-------|-----------|---------------------|
| `SCHEDULED` | Flash sale dijadwalkan, belum dimulai | → `ACTIVE` atau → `CANCELLED` |
| `ACTIVE` | Flash sale sedang berlangsung, harga `flash_price` berlaku | → `ENDED` atau → `CANCELLED` |
| `ENDED` | Flash sale telah berakhir secara normal (melewati `ends_at`) | *(status akhir)* |
| `CANCELLED` | Flash sale dibatalkan oleh penjual sebelum berakhir | *(status akhir)* |

---

## 5. Relationship Explanation

### `live_sessions` → `featured_products` (One-to-Many)

```
live_sessions ||--o{ featured_products : "menampilkan"
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | One-to-Many — satu sesi live dapat menampilkan banyak produk secara bergantian |
| **Foreign Key** | `featured_products.session_id` → `live_sessions.id` (FK internal) |
| **Kardinalitas** | Satu `live_session` dapat memiliki nol atau lebih `featured_products`. Satu `featured_product` hanya tergabung dalam satu sesi. |
| **Makna Bisnis** | Setiap kali penjual mengangkat produk ke layar selama siaran, satu baris baru ditambahkan. Riwayat seluruh produk yang pernah ditampilkan dalam satu sesi dapat dilihat dari tabel ini. |

---

### `live_sessions` → `flash_sales` (One-to-Many)

```
live_sessions ||--o{ flash_sales : "mengadakan"
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | One-to-Many — satu sesi live dapat mengadakan banyak flash sale (untuk produk-produk yang berbeda, atau flash sale berurutan) |
| **Foreign Key** | `flash_sales.session_id` → `live_sessions.id` (FK internal) |
| **Kardinalitas** | Satu `live_session` dapat memiliki nol atau lebih `flash_sales`. Satu `flash_sale` hanya tergabung dalam satu sesi. |
| **Makna Bisnis** | Flash sale hanya dapat diadakan dalam konteks sesi live yang sedang berlangsung. Jika sesi live berakhir, flash sale yang masih berstatus `ACTIVE` juga harus ditransisikan ke `ENDED`. |

---

### `featured_products` → `flash_sales` (Many-to-One, Opsional)

```
featured_products }o--|| flash_sales : "dapat memiliki"
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | Hubungan logis melalui `product_id` yang sama — sebuah featured product dapat memiliki flash sale yang aktif pada saat yang bersamaan |
| **Catatan** | Hubungan ini tidak diwujudkan sebagai FK langsung antara dua tabel, melainkan melalui kesamaan `product_id` dan `session_id`. `order-service` yang mengonsumsi data ini akan mengambil flash sale aktif berdasarkan `product_id` dan waktu saat ini. |
| **Makna Bisnis** | Sebuah produk yang sedang ditampilkan (`featured`) tidak selalu sedang dalam flash sale. Demikian pula, flash sale dapat diaktifkan meski produk tidak sedang menjadi featured utama. |

---

### Referensi Lintas Service (UUID Reference, Bukan FK Database)

| Kolom | Merujuk ke | Alasan Bukan FK |
|-------|-----------|----------------|
| `featured_products.product_id` | `catalog_db.products.id` | `catalog_db` berada di service terpisah |
| `flash_sales.product_id` | `catalog_db.products.id` | `catalog_db` berada di service terpisah |
| `live_sessions.seller_id` | Akun penjual (di luar scope) | Manajemen akun tidak dikelola `live-service` |

---

## 6. Validasi Flash Sale Aktif

Salah satu fungsi paling kritis `live-service` adalah menjawab pertanyaan dari `order-service`:

> *"Apakah flash sale untuk produk X sedang aktif sekarang? Jika ya, berapa harganya?"*

Validasi ini dilakukan dengan query ke tabel `flash_sales` menggunakan dua kondisi utama:

```
Query validasi flash sale aktif:

SELECT flash_price
FROM flash_sales
WHERE product_id = {product_id}
  AND status     = 'ACTIVE'
  AND starts_at  <= NOW()
  AND ends_at    >= NOW()
LIMIT 1
```

**Penjelasan kondisi:**

| Kondisi | Keterangan |
|---------|-----------|
| `product_id = {id}` | Mencari flash sale untuk produk yang spesifik |
| `status = 'ACTIVE'` | Hanya flash sale yang statusnya aktif |
| `starts_at <= NOW()` | Flash sale sudah dimulai |
| `ends_at >= NOW()` | Flash sale belum berakhir |

**Kemungkinan hasil:**

| Hasil | Tindakan di `order-service` |
|-------|-----------------------------|
| Ditemukan satu baris | Gunakan `flash_price` sebagai harga pembelian, `price_type = 'FLASH_SALE'` |
| Tidak ditemukan | Gunakan harga normal dari `catalog-service`, `price_type = 'NORMAL'` |

---

## 7. Siklus Hidup Sesi Live dan Flash Sale

### Siklus Hidup `live_sessions`

```
Penjual membuat sesi
        │
        ▼
  [SCHEDULED] ──── Penjual mulai siaran ────► [ACTIVE]
                                                  │
                              ┌───────────────────┤
                              │                   │
                         Penjual jeda         Penjual akhiri
                              │                   │
                              ▼                   ▼
                          [PAUSED]            [ENDED]
                              │
                    Penjual lanjut siaran
                              │
                              ▼
                          [ACTIVE]
```

### Siklus Hidup `flash_sales`

```
Penjual membuat flash sale
        │
        ▼
  [SCHEDULED] ──── starts_at tercapai / penjual aktifkan ────► [ACTIVE]
                                                                    │
                                              ┌─────────────────────┤
                                              │                     │
                                        ends_at tercapai     Penjual batalkan
                                              │                     │
                                              ▼                     ▼
                                          [ENDED]             [CANCELLED]
```

**Perubahan kolom pada setiap transisi sesi live:**

| Transisi | Kolom yang Berubah |
|----------|--------------------|
| `SCHEDULED` → `ACTIVE` | `status`, `started_at = NOW()`, `updated_at` |
| `ACTIVE` → `PAUSED` | `status`, `updated_at` |
| `PAUSED` → `ACTIVE` | `status`, `updated_at` |
| `ACTIVE` / `PAUSED` → `ENDED` | `status`, `ended_at = NOW()`, `updated_at` |

---

## 8. Design Notes

### DN-01: UUID sebagai Primary Key
Semua primary key menggunakan `UUID` untuk konsistensi dengan service lain dan keamanan sistem terdistribusi. `flash_sale.id` tidak diekspos ke luar secara langsung — yang diekspos adalah `flash_price` sebagai hasil validasi.

### DN-02: `live-service` Tidak Boleh Mengubah Stok
`live-service` tidak memiliki akses ke `stock_db` dan tidak memanggil endpoint stok secara langsung. Ketika flash sale dimulai, `live-service` hanya mempublikasikan event `flash_sale.started` ke message broker. `stock-service` dan service lain dapat bereaksi terhadap event tersebut jika diperlukan, tetapi inisiatif perubahan stok tetap berada di tangan `order-service` melalui operasi reserve/commit/release.

### DN-03: `live-service` Tidak Membuat Pesanan
`live-service` tidak memiliki akses ke `order_db` dan tidak memanggil endpoint `order-service`. Ketika pengguna menekan tombol beli selama siaran, permintaan tersebut ditangani oleh `order-service`, bukan `live-service`. `live-service` hanya berperan sebagai penyedia informasi flash sale yang dikonsultasikan oleh `order-service`.

### DN-04: `product_id` Tanpa FK Lintas Database
Kolom `product_id` di `featured_products` dan `flash_sales` disimpan sebagai UUID biasa tanpa foreign key ke `catalog_db`. Konsekuensinya, `live-service` tidak dapat memvalidasi keberadaan produk secara otomatis di level database. Validasi bahwa `product_id` valid dilakukan di lapisan aplikasi — `live-service` dapat memanggil `catalog-service` untuk memverifikasi sebelum menyimpan data.

### DN-05: `starts_at` dan `ends_at` sebagai Fondasi Validasi Temporal
Dua kolom ini adalah kunci untuk menjawab pertanyaan "apakah flash sale sedang aktif?". Query validasi menggunakan `starts_at <= NOW() AND ends_at >= NOW()` untuk memastikan akurasi temporal. Indeks pada kombinasi `(product_id, status, starts_at, ends_at)` sangat direkomendasikan untuk performa optimal, mengingat query ini dipanggil oleh `order-service` setiap kali ada permintaan pembelian selama flash sale berlangsung.

### DN-06: Flash Sale Dapat Diadakan Tanpa Featured Product
Desain ini memisahkan konsep "produk yang ditampilkan di layar" (`featured_products`) dari "produk yang sedang flash sale" (`flash_sales`). Keduanya terhubung secara logis melalui `product_id` dan `session_id`, tetapi tidak terikat secara ketat. Ini memberikan fleksibilitas kepada penjual untuk mengaktifkan flash sale tanpa harus menjadikan produk tersebut sebagai featured utama saat itu.

### DN-07: Soft Delete melalui `status`
Sesi live dan flash sale tidak dihapus secara fisik. Perubahan status ke `ENDED` atau `CANCELLED` berfungsi sebagai *soft delete* yang mempertahankan data historis untuk keperluan audit dan analitik.

### DN-08: Batasan Akses
Tidak ada service lain yang diizinkan mengakses `live_db` secara langsung. Semua interaksi — baik membaca status flash sale maupun data sesi live — harus melalui endpoint REST yang disediakan oleh `live-service`.
