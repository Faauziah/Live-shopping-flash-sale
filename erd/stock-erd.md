# ERD — `stock-service` (`stock_db`)

> **Status Dokumen:** Rancangan ERD (bukan implementasi SQL)
> **Versi:** 1.0
> **Terakhir Diperbarui:** Agustus 2026
> **Pemilik Database:** `stock-service`

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Data Ownership](#2-data-ownership)
3. [Diagram ERD](#3-diagram-erd)
4. [Deskripsi Tabel dan Kolom](#4-deskripsi-tabel-dan-kolom)
   - [stocks](#41-tabel-stocks)
   - [reservations](#42-tabel-reservations)
5. [Relationship Explanation](#5-relationship-explanation)
6. [Operasi Stok dan Dukungan ERD](#6-operasi-stok-dan-dukungan-erd)
   - [Reserve](#61-operasi-reserve)
   - [Commit](#62-operasi-commit)
   - [Release](#63-operasi-release)
   - [Timeout / Expiration](#64-operasi-timeout--expiration)
7. [Dukungan Anti-Overselling](#7-dukungan-anti-overselling)
8. [Design Notes](#8-design-notes)

---

## 1. Gambaran Umum

`stock_db` adalah database yang secara eksklusif dimiliki oleh `stock-service`. Database ini menyimpan seluruh data yang berkaitan dengan ketersediaan stok produk, termasuk stok tersedia, stok yang sedang direservasi, stok yang sudah terjual, serta riwayat reservasi beserta statusnya.

`stock-service` merupakan **_single source of truth_** untuk semua keputusan yang berkaitan dengan ketersediaan stok. Tidak ada service lain yang diizinkan membaca atau memodifikasi data stok secara langsung melalui database.

**Prinsip utama:**

- Setiap operasi yang mengubah nilai stok (`reserve`, `commit`, `release`) harus dilaksanakan dalam satu **transaksi atomik** yang tidak dapat dibagi.
- Nilai `available_stock` tidak boleh pernah bernilai negatif dalam kondisi apapun.
- Relasi ke entitas dari service lain (`product_id`, `order_id`) **tidak menggunakan foreign key database** karena melanggar prinsip isolasi antar service. Referensi tersebut disimpan sebagai kolom UUID biasa.

---

## 2. Data Ownership

| Data | Pemilik | Keterangan |
|------|---------|-----------|
| `stocks` | `stock-service` | Jumlah stok tersedia, tereservasi, dan terjual per produk |
| `available_stock` | `stock-service` | Stok yang saat ini tersedia untuk dibeli |
| `reserved_stock` | `stock-service` | Stok yang sedang dikunci untuk order yang belum selesai |
| `sold_stock` | `stock-service` | Stok yang telah terjual dan dikonfirmasi |
| `reservations` | `stock-service` | Riwayat dan status setiap reservasi stok |

**Data yang BUKAN milik `stock-service`:**

| Data | Pemilik Sebenarnya |
|------|-------------------|
| Informasi produk (nama, harga) | `catalog-service` |
| Detail pesanan | `order-service` |
| Sesi live & flash sale | `live-service` |

**Referensi lintas service di `stock_db`:**

| Kolom | Merujuk ke | Tipe Referensi |
|-------|-----------|----------------|
| `stocks.product_id` | `products.id` di `catalog_db` | UUID reference (bukan FK database) |
| `reservations.product_id` | `products.id` di `catalog_db` | UUID reference (bukan FK database) |
| `reservations.order_id` | `orders.id` di `order_db` | UUID reference (bukan FK database) |

---

## 3. Diagram ERD

```mermaid
erDiagram
    stocks {
        UUID    id                  PK  "Identifikasi unik baris stok"
        UUID    product_id          "Referensi ke product di catalog-service (bukan FK DB)"
        INT     available_stock     "Stok tersedia untuk dibeli (selalu >= 0)"
        INT     reserved_stock      "Stok yang sedang dikunci oleh reservasi aktif"
        INT     sold_stock          "Stok yang sudah terjual dan dikonfirmasi"
        TIMESTAMP created_at        "Waktu data stok pertama kali dibuat"
        TIMESTAMP updated_at        "Waktu data stok terakhir diperbarui"
    }

    reservations {
        UUID    id                  PK  "Identifikasi unik reservasi (reservation_id)"
        UUID    stock_id            FK  "Referensi ke stocks.id (internal FK dalam stock_db)"
        UUID    product_id          "Referensi ke product di catalog-service (bukan FK DB)"
        UUID    order_id            "Referensi ke order di order-service (bukan FK DB)"
        INT     quantity            "Jumlah stok yang direservasi"
        VARCHAR status              "Status reservasi: PENDING, COMMITTED, RELEASED, EXPIRED"
        TIMESTAMP expires_at        "Batas waktu reservasi harus di-commit sebelum expired"
        TIMESTAMP created_at        "Waktu reservasi dibuat"
        TIMESTAMP updated_at        "Waktu status reservasi terakhir diperbarui"
    }

    stocks ||--o{ reservations : "memiliki"
```

---

## 4. Deskripsi Tabel dan Kolom

### 4.1 Tabel `stocks`

**Deskripsi:**
Menyimpan kondisi stok terkini untuk setiap produk. Setiap baris merepresentasikan satu produk beserta tiga dimensi stoknya: tersedia, direservasi, dan terjual. Tabel ini adalah baris data yang paling kritis dalam seluruh sistem — setiap operasi pembelian pada akhirnya akan membaca dan mengubah nilai di sini.

> **Invariant yang harus selalu terpenuhi:**
> `available_stock + reserved_stock + sold_stock = total_stock (konstan)`
> `available_stock >= 0` (tidak boleh negatif dalam kondisi apapun)

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap baris stok. Dibangkitkan otomatis oleh sistem. |
| `product_id` | `UUID` | `NOT NULL`, `UNIQUE` | Referensi ke `products.id` di `catalog_db`. Bersifat unik — satu produk hanya memiliki satu baris stok. **Ini bukan foreign key database** karena `catalog_db` berada di service yang berbeda. |
| `available_stock` | `INT` | `NOT NULL`, `DEFAULT 0`, `CHECK >= 0` | Jumlah unit produk yang saat ini tersedia untuk dibeli oleh pengguna. Nilai ini berkurang saat reservasi berhasil dan bertambah kembali saat reservasi di-release. |
| `reserved_stock` | `INT` | `NOT NULL`, `DEFAULT 0`, `CHECK >= 0` | Jumlah unit produk yang sedang dikunci untuk pesanan yang belum dikonfirmasi. Nilai ini bertambah saat reservasi berhasil dan berkurang saat reservasi di-commit atau di-release. |
| `sold_stock` | `INT` | `NOT NULL`, `DEFAULT 0`, `CHECK >= 0` | Jumlah unit produk yang telah berhasil terjual (pembayaran dikonfirmasi). Nilai ini bertambah saat reservasi di-commit dan tidak dapat berkurang kecuali ada pembatalan setelah konfirmasi (di luar scope). |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu saat baris stok pertama kali dibuat, biasanya bersamaan dengan pendaftaran produk baru. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu terakhir kali nilai stok diperbarui. Diperbarui otomatis setiap ada operasi reserve, commit, atau release. |

---

### 4.2 Tabel `reservations`

**Deskripsi:**
Menyimpan setiap catatan reservasi stok yang pernah dibuat. Setiap kali pengguna membuat pesanan dan stok berhasil dikunci, satu baris reservasi baru dibuat di sini. Tabel ini mendukung empat status dalam siklus hidupnya: `PENDING`, `COMMITTED`, `RELEASED`, dan `EXPIRED`.

Kolom `order_id` dan `product_id` di tabel ini adalah referensi UUID ke service lain — keduanya **bukan foreign key database** karena database `order_db` dan `catalog_db` berada di luar `stock_db`.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap reservasi (`reservation_id`). Nilai ini dikirimkan ke `order-service` sebagai bukti bahwa reservasi berhasil, dan digunakan kembali saat melakukan commit atau release. |
| `stock_id` | `UUID` | `FK → stocks.id`, `NOT NULL` | Referensi ke baris stok produk yang direservasi. Ini adalah **foreign key internal** dalam `stock_db` yang valid. |
| `product_id` | `UUID` | `NOT NULL` | Salinan referensi ke produk di `catalog-service`. Disimpan sebagai UUID biasa untuk memudahkan query tanpa harus bergabung ke tabel `stocks`. **Bukan FK database.** |
| `order_id` | `UUID` | `NOT NULL`, `UNIQUE` | Referensi ke pesanan di `order-service` yang memicu reservasi ini. Bersifat unik — satu pesanan hanya boleh memiliki satu reservasi aktif. Digunakan sebagai kunci idempotency untuk mencegah reservasi ganda. **Bukan FK database.** |
| `quantity` | `INT` | `NOT NULL`, `CHECK > 0` | Jumlah unit stok yang direservasi dalam satu transaksi pembelian. Harus bernilai positif. |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'PENDING'` | Status siklus hidup reservasi. Nilai yang diizinkan: `PENDING`, `COMMITTED`, `RELEASED`, `EXPIRED`. Hanya boleh bertransisi sesuai alur yang telah ditentukan (lihat bagian 6). |
| `expires_at` | `TIMESTAMP` | `NOT NULL` | Batas waktu reservasi harus di-commit. Jika lewat batas ini dan status masih `PENDING`, reservasi akan otomatis bertransisi ke `EXPIRED` dan stok dikembalikan. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu reservasi pertama kali dibuat. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu terakhir status reservasi diperbarui. Diperbarui setiap kali terjadi transisi status. |

**Nilai yang Valid untuk Kolom `status`:**

| Nilai | Keterangan |
|-------|-----------|
| `PENDING` | Reservasi baru dibuat. Stok sudah dikunci, menunggu konfirmasi pembayaran. |
| `COMMITTED` | Pembayaran berhasil dikonfirmasi. Stok berpindah dari `reserved` ke `sold`. |
| `RELEASED` | Pesanan dibatalkan secara eksplisit. Stok dikembalikan ke `available`. |
| `EXPIRED` | Batas waktu pembayaran terlewat. Stok dikembalikan ke `available` secara otomatis. |

---

## 5. Relationship Explanation

### `stocks` → `reservations` (One-to-Many)

```
stocks ||--o{ reservations : "memiliki"
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | One-to-Many (`1` baris stok dapat memiliki `0` atau lebih reservasi) |
| **Foreign Key** | `reservations.stock_id` → `stocks.id` (FK internal dalam `stock_db`) |
| **Kardinalitas** | Satu produk hanya memiliki satu baris di `stocks`, namun dapat memiliki banyak riwayat reservasi di `reservations` — dari semua pengguna yang pernah mereservasi produk tersebut. |
| **Nullable** | `stock_id` bersifat `NOT NULL` — setiap reservasi wajib terikat ke baris stok yang valid. |

### Referensi Lintas Service (UUID Reference, Bukan FK Database)

Kolom `product_id` di `stocks` dan `reservations`, serta `order_id` di `reservations`, merujuk ke entitas di service lain. Referensi ini **disengaja tidak dijadikan foreign key database** karena:

1. Database `catalog_db` dan `order_db` berada di service yang berbeda dan tidak dapat di-join secara langsung.
2. Menjadikannya FK database akan menciptakan ketergantungan teknis antar service yang melanggar prinsip isolasi microservices.
3. Integritas referensi lintas service ditegakkan melalui validasi di lapisan aplikasi (`order-service` memanggil `catalog-service` untuk memvalidasi produk sebelum meminta reservasi).

---

## 6. Operasi Stok dan Dukungan ERD

### 6.1 Operasi Reserve

Terjadi ketika pengguna membuat pesanan baru dan stok perlu dikunci.

**Alur perubahan data:**

```
Input:  product_id, order_id, quantity

1. Baca baris di stocks WHERE product_id = {id} FOR UPDATE
   (Row-level lock agar tidak ada transaksi lain yang membaca
    atau mengubah baris ini sebelum transaksi ini selesai)

2. Periksa: IF available_stock >= quantity THEN

3. UPDATE stocks SET
     available_stock = available_stock - quantity,
     reserved_stock  = reserved_stock  + quantity,
     updated_at      = NOW()
   WHERE product_id = {id}

4. INSERT INTO reservations (
     id, stock_id, product_id, order_id,
     quantity, status, expires_at, created_at, updated_at
   ) VALUES (
     uuid(), {stock_id}, {product_id}, {order_id},
     {quantity}, 'PENDING', NOW() + interval '10 minutes', NOW(), NOW()
   )

5. COMMIT transaksi → kembalikan reservation_id ke order-service

ELSE:
   ROLLBACK → kembalikan error "Stok tidak mencukupi"
```

**Perubahan nilai kolom:**

| Kolom | Sebelum | Sesudah |
|-------|---------|---------|
| `available_stock` | 10 | 8 |
| `reserved_stock` | 0 | 2 |
| `sold_stock` | 0 | 0 |
| `reservations.status` | — | `PENDING` |

---

### 6.2 Operasi Commit

Terjadi ketika pembayaran berhasil dikonfirmasi oleh `order-service`.

**Alur perubahan data:**

```
Input:  reservation_id

1. Baca baris di reservations WHERE id = {reservation_id}
   Periksa: status = 'PENDING' DAN expires_at > NOW()

2. Baca baris di stocks WHERE id = {stock_id} FOR UPDATE

3. UPDATE stocks SET
     reserved_stock = reserved_stock - quantity,
     sold_stock     = sold_stock     + quantity,
     updated_at     = NOW()
   WHERE id = {stock_id}

4. UPDATE reservations SET
     status     = 'COMMITTED',
     updated_at = NOW()
   WHERE id = {reservation_id}

5. COMMIT transaksi
```

**Perubahan nilai kolom:**

| Kolom | Sebelum | Sesudah |
|-------|---------|---------|
| `available_stock` | 8 | 8 |
| `reserved_stock` | 2 | 0 |
| `sold_stock` | 0 | 2 |
| `reservations.status` | `PENDING` | `COMMITTED` |

---

### 6.3 Operasi Release

Terjadi ketika pesanan dibatalkan secara eksplisit oleh pengguna atau sistem.

**Alur perubahan data:**

```
Input:  reservation_id

1. Baca baris di reservations WHERE id = {reservation_id}
   Periksa: status = 'PENDING'

2. Baca baris di stocks WHERE id = {stock_id} FOR UPDATE

3. UPDATE stocks SET
     available_stock = available_stock + quantity,
     reserved_stock  = reserved_stock  - quantity,
     updated_at      = NOW()
   WHERE id = {stock_id}

4. UPDATE reservations SET
     status     = 'RELEASED',
     updated_at = NOW()
   WHERE id = {reservation_id}

5. COMMIT transaksi
```

**Perubahan nilai kolom:**

| Kolom | Sebelum | Sesudah |
|-------|---------|---------|
| `available_stock` | 8 | 10 |
| `reserved_stock` | 2 | 0 |
| `sold_stock` | 0 | 0 |
| `reservations.status` | `PENDING` | `RELEASED` |

---

### 6.4 Operasi Timeout / Expiration

Terjadi secara otomatis melalui background job ketika batas waktu reservasi terlewati tanpa ada commit.

**Alur perubahan data:**

```
Background job berjalan secara periodik (misalnya setiap 1 menit):

1. Cari semua reservasi:
   SELECT * FROM reservations
   WHERE status = 'PENDING' AND expires_at < NOW()

2. Untuk setiap reservasi yang ditemukan:
   a. Baca baris di stocks WHERE id = {stock_id} FOR UPDATE
   b. UPDATE stocks SET
        available_stock = available_stock + quantity,
        reserved_stock  = reserved_stock  - quantity,
        updated_at      = NOW()
   c. UPDATE reservations SET
        status     = 'EXPIRED',
        updated_at = NOW()
   d. COMMIT transaksi per reservasi

3. Kirim event stock.released ke message broker (opsional)
   untuk memberitahu order-service agar memperbarui status order → CANCELLED
```

**Perubahan nilai kolom:**

| Kolom | Sebelum | Sesudah |
|-------|---------|---------|
| `available_stock` | 8 | 10 |
| `reserved_stock` | 2 | 0 |
| `sold_stock` | 0 | 0 |
| `reservations.status` | `PENDING` | `EXPIRED` |

---

### Ringkasan Transisi Status Reservasi

```
              reserve()
[—]  ──────────────────────►  PENDING
                                 │
               ┌─────────────────┼────────────────────┐
               │                 │                    │
          commit()           release()           expires_at < NOW()
               │                 │                    │
               ▼                 ▼                    ▼
          COMMITTED           RELEASED             EXPIRED
```

---

## 7. Dukungan Anti-Overselling

Rancangan ERD ini secara struktural mencegah overselling melalui beberapa mekanisme:

### 7.1 Constraint `available_stock >= 0`

Kolom `available_stock` di tabel `stocks` memiliki constraint `CHECK (available_stock >= 0)`. Meski lapisan aplikasi sudah memvalidasi sebelum melakukan update, constraint ini bertindak sebagai **jaring pengaman terakhir** di level database. Jika terjadi bug yang lolos dari validasi aplikasi, database akan menolak transaksi tersebut.

### 7.2 `product_id` Bersifat `UNIQUE` di Tabel `stocks`

Dengan menjadikan `product_id` unik, dijamin bahwa setiap produk hanya memiliki **tepat satu baris stok**. Ini mencegah situasi di mana dua baris stok untuk produk yang sama ditemukan, yang bisa mengakibatkan perhitungan ganda.

### 7.3 `order_id` Bersifat `UNIQUE` di Tabel `reservations`

Dengan menjadikan `order_id` unik di `reservations`, dijamin bahwa satu pesanan hanya dapat menghasilkan **satu reservasi**. Ini adalah mekanisme **idempotency** — jika `order-service` mengirim permintaan reservasi dua kali untuk `order_id` yang sama (karena retry), `stock-service` cukup mengembalikan reservasi yang sudah ada tanpa membuat reservasi baru.

### 7.4 Transaksi Atomik dengan Row-Level Lock

Operasi reserve membaca dan memperbarui `available_stock` menggunakan `FOR UPDATE` (row-level lock). Ini memastikan bahwa dalam kondisi concurrent purchase:

```
Pengguna A dan Pengguna B sama-sama menekan beli saat available_stock = 1:

T=0  Transaksi A: SELECT ... FOR UPDATE → berhasil mendapat lock
T=0  Transaksi B: SELECT ... FOR UPDATE → MENUNGGU (diblokir oleh lock A)
T=1  Transaksi A: available_stock = 1 >= 1 → lanjut reserve → COMMIT
     → available_stock menjadi 0, lock dilepas
T=2  Transaksi B: mendapat lock → available_stock = 0 < 1 → ROLLBACK
     → Pengguna B mendapat error "Stok tidak mencukupi"
```

### 7.5 Tabel `reservations` sebagai Audit Trail

Seluruh riwayat operasi stok tersimpan di tabel `reservations`. Ini memungkinkan rekonstruksi kondisi stok pada titik waktu manapun, serta memudahkan deteksi anomali seperti reservasi ganda atau commit tanpa reservasi sebelumnya.

---

## 8. Design Notes

### DN-01: UUID sebagai Primary Key
Semua primary key menggunakan `UUID` untuk konsistensi dengan service lain dan keamanan sistem terdistribusi. `reservation_id` yang dikembalikan ke `order-service` adalah UUID yang aman untuk diekspos melalui API.

### DN-02: Tidak Ada Tabel `products` atau `orders` di `stock_db`
`stock-service` menyimpan referensi ke produk dan pesanan hanya sebagai kolom UUID biasa — bukan tabel terpisah dan bukan foreign key antar database. Ini adalah konsekuensi langsung dari pola **Database per Service**. Validasi bahwa `product_id` atau `order_id` tersebut valid dilakukan di lapisan service (oleh `order-service` yang memanggil `catalog-service`), bukan di lapisan database `stock-service`.

### DN-03: `expires_at` sebagai Fondasi Timeout Otomatis
Kolom `expires_at` di tabel `reservations` memungkinkan background job untuk menemukan dan memproses reservasi yang kedaluwarsa dengan satu query sederhana. Durasi timeout (misalnya 10 menit) ditentukan oleh konfigurasi aplikasi, bukan di-hardcode di database.

### DN-04: `updated_at` untuk Deteksi Perubahan
Kolom `updated_at` di kedua tabel diperbarui setiap kali ada perubahan. Ini berguna untuk keperluan audit, debugging, dan deteksi apakah ada perubahan yang tidak diharapkan dalam periode tertentu.

### DN-05: Tiga Kolom Stok Menjamin Transparansi
Dengan memisahkan stok menjadi `available_stock`, `reserved_stock`, dan `sold_stock` (bukan hanya satu kolom), status stok dapat dibaca secara eksplisit tanpa perlu agregasi dari tabel lain. Ini mempercepat respons untuk query seperti "berapa stok tersedia sekarang?" menjadi O(1) — cukup baca satu baris.

### DN-06: Batasan Akses
Tidak ada service lain yang diizinkan untuk mengakses `stock_db` secara langsung. Semua operasi stok — baik baca maupun tulis — harus dilakukan melalui endpoint REST yang disediakan oleh `stock-service`. Ini menjamin bahwa `stock-service` tetap menjadi satu-satunya pihak yang mengatur konsistensi data stok.
