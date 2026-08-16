# ERD — `order-service` (`order_db`)

> **Status Dokumen:** Rancangan ERD (bukan implementasi SQL)
> **Versi:** 1.0
> **Terakhir Diperbarui:** Agustus 2026
> **Pemilik Database:** `order-service`

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Data Ownership](#2-data-ownership)
3. [Diagram ERD](#3-diagram-erd)
4. [Deskripsi Tabel dan Kolom](#4-deskripsi-tabel-dan-kolom)
   - [orders](#41-tabel-orders)
   - [order\_items](#42-tabel-order_items)
5. [Relationship Explanation](#5-relationship-explanation)
6. [Konsep Price Snapshot](#6-konsep-price-snapshot)
7. [Siklus Hidup Order](#7-siklus-hidup-order)
8. [Design Notes](#8-design-notes)

---

## 1. Gambaran Umum

`order_db` adalah database yang secara eksklusif dimiliki oleh `order-service`. Database ini menyimpan seluruh data yang berkaitan dengan pesanan pengguna, mulai dari pembuatan pesanan, item yang dipesan, harga pada saat pembelian, hingga status pesanan sepanjang siklus hidupnya.

`order-service` bertanggung jawab atas satu alur bisnis yang kritis: menerima permintaan beli dari pengguna, mengorkestrasi validasi ke service lain (`catalog-service`, `live-service`, `stock-service`), menyimpan hasilnya, dan mengelola perubahan status pesanan hingga selesai atau dibatalkan.

**Prinsip utama:**

- `order-service` **tidak memiliki** data produk, stok, sesi live, atau flash sale. Ia hanya menyimpan **hasil dari proses pembelian** — termasuk snapshot harga yang berlaku saat transaksi terjadi.
- Referensi ke entitas dari service lain (`user_id`, `product_id`, `reservation_id`) disimpan sebagai kolom UUID biasa, **bukan foreign key database lintas service**.
- Tidak ada service lain yang diizinkan mengakses `order_db` secara langsung.

---

## 2. Data Ownership

| Data | Pemilik | Keterangan |
|------|---------|-----------|
| `orders` | `order-service` | Data pesanan beserta status dan total harga |
| `order_items` | `order-service` | Detail item dalam pesanan beserta snapshot harga |
| `OrderStatus` | `order-service` | Nilai status pesanan: PENDING, CONFIRMED, CANCELLED |
| `PriceSnapshot` | `order-service` | Harga yang berlaku saat order dibuat, disimpan di `order_items.unit_price` |

**Data yang BUKAN milik `order-service`:**

| Data | Pemilik Sebenarnya |
|------|-------------------|
| Informasi produk (nama, harga normal) | `catalog-service` |
| Stok dan reservasi | `stock-service` |
| Sesi live & flash sale | `live-service` |
| Akun pengguna | *(di luar scope project)* |

**Referensi lintas service di `order_db`:**

| Kolom | Merujuk ke | Tipe Referensi |
|-------|-----------|----------------|
| `orders.user_id` | Akun pengguna (di luar scope) | UUID reference (bukan FK database) |
| `orders.reservation_id` | `reservations.id` di `stock_db` | UUID reference (bukan FK database) |
| `order_items.product_id` | `products.id` di `catalog_db` | UUID reference (bukan FK database) |

---

## 3. Diagram ERD

```mermaid
erDiagram
    orders {
        UUID        id                  PK  "Identifikasi unik pesanan (order_id)"
        UUID        user_id             "Referensi ke pengguna (bukan FK DB)"
        UUID        reservation_id      "Referensi ke reservasi di stock-service (bukan FK DB)"
        VARCHAR     status              "Status pesanan: PENDING, CONFIRMED, CANCELLED"
        DECIMAL     total_price         "Total harga keseluruhan pesanan"
        VARCHAR     price_type          "Jenis harga yang dipakai: NORMAL atau FLASH_SALE"
        TIMESTAMP   ordered_at          "Waktu pengguna membuat pesanan"
        TIMESTAMP   confirmed_at        "Waktu pesanan dikonfirmasi, nullable"
        TIMESTAMP   cancelled_at        "Waktu pesanan dibatalkan, nullable"
        TIMESTAMP   created_at          "Waktu baris data dibuat"
        TIMESTAMP   updated_at          "Waktu baris data terakhir diperbarui"
    }

    order_items {
        UUID        id                  PK  "Identifikasi unik item pesanan"
        UUID        order_id            FK  "Referensi ke orders.id (FK internal)"
        UUID        product_id          "Referensi ke produk di catalog-service (bukan FK DB)"
        VARCHAR     product_name        "Snapshot nama produk saat order dibuat"
        INT         quantity            "Jumlah unit yang dipesan"
        DECIMAL     unit_price          "Snapshot harga per unit saat order dibuat"
        DECIMAL     subtotal            "unit_price x quantity"
        TIMESTAMP   created_at          "Waktu baris data dibuat"
    }

    orders ||--o{ order_items : "memiliki"
```

---

## 4. Deskripsi Tabel dan Kolom

### 4.1 Tabel `orders`

**Deskripsi:**
Menyimpan satu baris data untuk setiap pesanan yang dibuat pengguna. Tabel ini merekam konteks pesanan secara keseluruhan: siapa yang memesan, berapa total yang harus dibayar, jenis harga yang berlaku, dan di tahap mana pesanan berada sekarang.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap pesanan (`order_id`). Dibangkitkan otomatis. Nilai ini dikirim ke `stock-service` saat meminta reservasi dan digunakan kembali saat commit atau release. |
| `user_id` | `UUID` | `NOT NULL` | Referensi ke akun pengguna yang membuat pesanan. **Bukan FK database** karena manajemen pengguna berada di luar scope `order-service`. Disimpan untuk keperluan riwayat dan audit. |
| `reservation_id` | `UUID` | `NOT NULL`, `UNIQUE` | Referensi ke reservasi yang berhasil dibuat di `stock-service`. Bersifat unik karena satu pesanan hanya boleh memiliki satu reservasi aktif. Digunakan kembali saat memanggil commit atau release. **Bukan FK database.** |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'PENDING'` | Status pesanan saat ini. Nilai yang diizinkan: `PENDING`, `CONFIRMED`, `CANCELLED`. Hanya boleh bertransisi sesuai alur yang telah ditentukan. |
| `total_price` | `DECIMAL(15,2)` | `NOT NULL`, `CHECK >= 0` | Total harga keseluruhan pesanan, merupakan jumlah dari semua `subtotal` di `order_items`. Disimpan secara eksplisit agar tidak perlu dihitung ulang setiap query. |
| `price_type` | `VARCHAR(20)` | `NOT NULL` | Jenis harga yang berlaku saat pesanan dibuat. Nilai: `NORMAL` (harga biasa dari catalog-service) atau `FLASH_SALE` (harga promosi dari live-service). Berguna untuk analitik dan audit. |
| `ordered_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu pengguna membuat pesanan. Berbeda dengan `created_at` — kolom ini secara semantik merepresentasikan waktu transaksi bisnis terjadi. |
| `confirmed_at` | `TIMESTAMP` | `NULLABLE` | Waktu pesanan berpindah ke status `CONFIRMED`. Bernilai `NULL` selama pesanan masih `PENDING` atau sudah `CANCELLED`. |
| `cancelled_at` | `TIMESTAMP` | `NULLABLE` | Waktu pesanan berpindah ke status `CANCELLED`. Bernilai `NULL` jika pesanan tidak dibatalkan. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris data pertama kali dibuat di database. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris data terakhir diperbarui. Diperbarui otomatis setiap kali terjadi perubahan kolom apapun. |

**Nilai yang Valid untuk Kolom `status`:**

| Nilai | Deskripsi | Transisi Selanjutnya |
|-------|-----------|---------------------|
| `PENDING` | Pesanan baru dibuat, menunggu pembayaran. Stok sudah direservasi. | → `CONFIRMED` atau → `CANCELLED` |
| `CONFIRMED` | Pembayaran berhasil. Stok telah di-commit di `stock-service`. | *(status akhir dalam scope ini)* |
| `CANCELLED` | Pesanan dibatalkan. Stok telah di-release di `stock-service`. | *(status akhir)* |

---

### 4.2 Tabel `order_items`

**Deskripsi:**
Menyimpan detail setiap item yang terdapat dalam suatu pesanan. Satu pesanan dapat memiliki satu atau lebih item. Tabel ini adalah tempat **price snapshot** disimpan — harga per unit produk pada saat pesanan dibuat diabadikan di sini agar tidak berubah meski harga flash sale berakhir atau harga normal produk diperbarui di kemudian hari.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap baris item pesanan. Dibangkitkan otomatis. |
| `order_id` | `UUID` | `FK → orders.id`, `NOT NULL` | Referensi ke pesanan induk yang memiliki item ini. Ini adalah **foreign key internal** yang valid dalam `order_db`. |
| `product_id` | `UUID` | `NOT NULL` | Referensi ke produk di `catalog-service`. **Bukan FK database.** Disimpan untuk mengetahui produk apa yang dipesan, berguna untuk keperluan tampilan riwayat dan analitik. |
| `product_name` | `VARCHAR(255)` | `NOT NULL` | **Snapshot nama produk** pada saat order dibuat. Disimpan agar nama produk dalam riwayat pesanan tidak berubah meski nama produk diperbarui di `catalog-service` di kemudian hari. |
| `quantity` | `INT` | `NOT NULL`, `CHECK > 0` | Jumlah unit produk yang dipesan dalam satu item. Harus bernilai positif. |
| `unit_price` | `DECIMAL(15,2)` | `NOT NULL`, `CHECK >= 0` | **Snapshot harga per unit** yang berlaku saat order dibuat. Jika flash sale aktif, ini adalah harga flash sale. Jika tidak, ini adalah harga normal dari `catalog-service`. Nilai ini tidak akan pernah berubah setelah order dibuat. |
| `subtotal` | `DECIMAL(15,2)` | `NOT NULL`, `CHECK >= 0` | Hasil perkalian `unit_price × quantity`. Disimpan secara eksplisit untuk menghindari perhitungan ulang dan memastikan konsistensi meski `unit_price` atau `quantity` (secara teori) berubah. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu baris item dibuat, bersamaan dengan pembuatan order induk. |

---

## 5. Relationship Explanation

### `orders` → `order_items` (One-to-Many)

```
orders ||--o{ order_items : "memiliki"
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | One-to-Many — satu pesanan dapat memiliki satu atau lebih item |
| **Foreign Key** | `order_items.order_id` → `orders.id` (FK internal dalam `order_db`) |
| **Kardinalitas** | Satu `order` memiliki minimal satu `order_item`. Satu `order_item` hanya dimiliki oleh satu `order`. |
| **Nullable** | `order_id` bersifat `NOT NULL` — item tidak bisa ada tanpa order induknya. |
| **On Delete** | Jika sebuah order dihapus secara fisik, semua `order_items` miliknya harus ikut dihapus (CASCADE). Namun dalam rancangan ini, penghapusan fisik tidak dilakukan — status digunakan sebagai soft delete. |

### Referensi Lintas Service (UUID Reference, Bukan FK Database)

| Kolom | Merujuk ke | Alasan Bukan FK |
|-------|-----------|----------------|
| `orders.user_id` | Pengguna (di luar scope) | Database pengguna tidak dikelola oleh `order-service` |
| `orders.reservation_id` | `stock_db.reservations.id` | `stock_db` berada di service berbeda, tidak bisa di-JOIN langsung |
| `order_items.product_id` | `catalog_db.products.id` | `catalog_db` berada di service berbeda, tidak bisa di-JOIN langsung |

Integritas referensi ini ditegakkan di lapisan **aplikasi**: `order-service` memanggil `catalog-service` untuk memvalidasi produk dan `stock-service` untuk memvalidasi reservasi sebelum menyimpan data ke `order_db`.

---

## 6. Konsep Price Snapshot

### Apa itu Price Snapshot?

Price snapshot adalah praktik menyimpan salinan harga yang berlaku **pada saat transaksi terjadi**, alih-alih menyimpan referensi ke harga yang bisa berubah di kemudian hari.

Dalam sistem ini, price snapshot diwujudkan melalui kolom `unit_price` dan `product_name` di tabel `order_items`.

### Mengapa Price Snapshot Diperlukan?

Perhatikan skenario berikut tanpa price snapshot:

```
T=10:00  Flash sale dimulai: harga produk A = Rp 49.900
T=10:01  Pengguna membuat order untuk produk A
         order_items.product_id = "prod-uuid-A"  ← hanya menyimpan referensi
T=10:05  Flash sale berakhir: harga produk A kembali = Rp 299.000
T=10:10  Pengguna membuka riwayat pesanan
         → Sistem mengambil harga dari catalog-service → Rp 299.000  ← SALAH!
```

Dengan price snapshot:

```
T=10:01  Pengguna membuat order untuk produk A
         order_items.unit_price    = 49.900   ← snapshot disimpan saat ini
         order_items.product_name  = "Smartphone XYZ"  ← snapshot nama disimpan

T=10:10  Pengguna membuka riwayat pesanan
         → Sistem membaca order_items.unit_price = 49.900  ← BENAR ✅
```

### Apa Saja yang Di-snapshot?

| Kolom | Data yang Di-snapshot | Alasan |
|-------|-----------------------|--------|
| `order_items.unit_price` | Harga per unit saat order dibuat | Harga flash sale/normal bisa berubah kapan saja |
| `order_items.product_name` | Nama produk saat order dibuat | Nama produk bisa diperbarui oleh penjual |
| `orders.price_type` | Jenis harga (`NORMAL`/`FLASH_SALE`) | Konteks harga perlu tercatat untuk audit |
| `orders.total_price` | Total harga saat order dibuat | Hasil agregasi dari semua unit_price × quantity |

### Konsekuensi Desain

- Kolom `unit_price` di `order_items` bersifat **immutable** setelah order dibuat — tidak boleh diubah oleh operasi apapun.
- `order-service` bertanggung jawab mengambil harga yang berlaku (dari `catalog-service` atau `live-service`) **sebelum** menyimpan order, bukan setelahnya.

---

## 7. Siklus Hidup Order

```
Pengguna menekan "Beli"
        │
        ▼
   [PENDING] ──────────────────────────────────────────┐
   order dibuat                                        │
   stok direservasi                                    │
   unit_price di-snapshot                              │
        │                                              │
        │  Pembayaran berhasil                         │  Dibatalkan / timeout
        ▼                                              ▼
  [CONFIRMED]                                    [CANCELLED]
  stok di-commit                                 stok di-release
  confirmed_at dicatat                           cancelled_at dicatat
```

**Perubahan kolom pada setiap transisi:**

| Transisi | Kolom yang Berubah |
|----------|--------------------|
| `(baru)` → `PENDING` | `status = 'PENDING'`, `ordered_at = NOW()`, semua kolom order_items diisi |
| `PENDING` → `CONFIRMED` | `status = 'CONFIRMED'`, `confirmed_at = NOW()`, `updated_at = NOW()` |
| `PENDING` → `CANCELLED` | `status = 'CANCELLED'`, `cancelled_at = NOW()`, `updated_at = NOW()` |

---

## 8. Design Notes

### DN-01: UUID sebagai Primary Key
Semua primary key menggunakan `UUID`. `order_id` yang dihasilkan dari sini digunakan sebagai kunci idempotency saat memanggil `stock-service` — jika `order-service` mengirim permintaan reservasi dua kali dengan `order_id` yang sama, `stock-service` cukup mengembalikan reservasi yang sudah ada.

### DN-02: `order_items.unit_price` adalah Immutable Snapshot
Kolom `unit_price` **tidak boleh diperbarui** setelah baris `order_items` dibuat. Ini berbeda dari kolom lain yang bisa berubah karena alasan operasional. Immutability ini dijaga di lapisan aplikasi, bukan dengan constraint database, namun tetap harus diperlakukan sebagai aturan yang tidak dapat dilanggar.

### DN-03: `subtotal` Disimpan Secara Eksplisit
Meskipun `subtotal` dapat dihitung dari `unit_price × quantity`, ia tetap disimpan sebagai kolom terpisah. Alasannya: menghindari perhitungan berulang pada setiap query, memastikan nilai yang ditampilkan konsisten meskipun ada perubahan logika kalkulasi di masa depan, dan mempercepat agregasi `total_price` di tabel `orders`.

### DN-04: `total_price` Disimpan di `orders`
Sama dengan `subtotal`, kolom `total_price` di tabel `orders` menyimpan hasil jumlah dari semua `subtotal` item. Ini menghindari query agregasi setiap kali detail pesanan dimuat, terutama penting dalam riwayat pesanan yang ditampilkan ke pengguna.

### DN-05: `price_type` untuk Transparansi Audit
Kolom `price_type` di tabel `orders` mencatat apakah harga yang digunakan adalah `NORMAL` atau `FLASH_SALE`. Ini berguna untuk keperluan analitik (berapa persen penjualan berasal dari flash sale?) dan audit (memastikan tidak ada penyalahgunaan harga flash sale di luar periode berlaku).

### DN-06: `confirmed_at` dan `cancelled_at` Sebagai Timestamp Bisnis
Menyimpan timestamp bisnis secara terpisah dari `updated_at` memungkinkan query analitik yang lebih bermakna, seperti "berapa rata-rata waktu dari order dibuat hingga dikonfirmasi?" tanpa perlu membaca event log.

### DN-07: Tidak Ada Tabel Produk, Stok, atau Sesi Live di `order_db`
Sesuai prinsip **Database per Service**, `order_db` hanya memiliki tabel yang menjadi tanggung jawab `order-service`. Informasi produk yang perlu ditampilkan dalam riwayat pesanan sudah di-snapshot ke `order_items.product_name` sehingga tidak perlu memanggil `catalog-service` hanya untuk menampilkan riwayat.

### DN-08: Batasan Akses
Tidak ada service lain yang diizinkan mengakses `order_db` secara langsung — baik untuk membaca maupun menulis. Semua interaksi dengan data pesanan harus melalui endpoint REST yang disediakan oleh `order-service`.
