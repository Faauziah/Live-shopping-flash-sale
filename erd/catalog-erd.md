# ERD — `catalog-service` (`catalog_db`)

> **Status Dokumen:** Rancangan ERD (bukan implementasi SQL)
> **Versi:** 1.0
> **Terakhir Diperbarui:** Agustus 2026
> **Pemilik Database:** `catalog-service`

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Data Ownership](#2-data-ownership)
3. [Diagram ERD](#3-diagram-erd)
4. [Deskripsi Tabel dan Kolom](#4-deskripsi-tabel-dan-kolom)
   - [categories](#41-tabel-categories)
   - [products](#42-tabel-products)
5. [Relationship Explanation](#5-relationship-explanation)
6. [Design Notes](#6-design-notes)

---

## 1. Gambaran Umum

`catalog_db` adalah database yang secara eksklusif dimiliki oleh `catalog-service`. Database ini menyimpan seluruh master data produk yang dijual pada platform Live Shopping & Flash Sale, mencakup kategori produk, identitas produk, deskripsi, gambar, dan harga normal.

**Prinsip utama:**

- Tidak ada service lain yang diizinkan mengakses `catalog_db` secara langsung.
- Service lain yang membutuhkan data produk harus mengambilnya melalui REST API milik `catalog-service`.
- `catalog_db` **tidak** menyimpan data stok, reservasi, pesanan, sesi live, flash sale, maupun harga flash sale. Data-data tersebut merupakan milik service lain.

---

## 2. Data Ownership

| Data | Pemilik | Keterangan |
|------|---------|-----------|
| `categories` | `catalog-service` | Klasifikasi pengelompokan produk |
| `products` | `catalog-service` | Identitas, deskripsi, gambar, dan harga normal produk |
| `NormalPrice` | `catalog-service` | Disimpan sebagai kolom `normal_price` dalam tabel `products` |

**Data yang BUKAN milik `catalog-service`:**

| Data | Pemilik Sebenarnya |
|------|-------------------|
| Stok produk | `stock-service` |
| Reservasi stok | `stock-service` |
| Data pesanan | `order-service` |
| Sesi live | `live-service` |
| Flash sale & harga flash sale | `live-service` |

---

## 3. Diagram ERD

```mermaid
erDiagram
    categories {
        UUID    id              PK  "Identifikasi unik kategori"
        VARCHAR name            "Nama kategori (unik, tidak boleh kosong)"
        TEXT    description     "Deskripsi singkat kategori"
        VARCHAR slug            "URL-friendly identifier, unik"
        BOOLEAN is_active       "Status aktif kategori (default: true)"
        TIMESTAMP created_at    "Waktu data dibuat"
        TIMESTAMP updated_at    "Waktu data terakhir diperbarui"
    }

    products {
        UUID    id              PK  "Identifikasi unik produk"
        UUID    category_id     FK  "Referensi ke categories.id"
        VARCHAR name            "Nama produk (tidak boleh kosong)"
        TEXT    description     "Deskripsi lengkap produk"
        VARCHAR image_url       "URL gambar utama produk"
        DECIMAL normal_price    "Harga normal produk (tidak boleh negatif)"
        VARCHAR sku             "Stock Keeping Unit, unik per produk"
        BOOLEAN is_active       "Status aktif produk (default: true)"
        TIMESTAMP created_at    "Waktu data dibuat"
        TIMESTAMP updated_at    "Waktu data terakhir diperbarui"
    }

    categories ||--o{ products : "memiliki"
```

---

## 4. Deskripsi Tabel dan Kolom

### 4.1 Tabel `categories`

**Deskripsi:**
Menyimpan daftar kategori yang digunakan untuk mengelompokkan produk. Setiap produk harus tergabung dalam satu kategori. Kategori bersifat independen — dapat dibuat, diaktifkan, atau dinonaktifkan tanpa mempengaruhi data produk secara langsung.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap kategori. Dibangkitkan secara otomatis oleh sistem menggunakan UUID v4. |
| `name` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` | Nama kategori yang ditampilkan kepada pengguna. Harus unik di seluruh tabel. Contoh: `"Elektronik"`, `"Fashion"`, `"Makanan & Minuman"`. |
| `description` | `TEXT` | `NULLABLE` | Deskripsi singkat mengenai isi atau cakupan kategori. Bersifat opsional. |
| `slug` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` | Representasi kategori dalam format URL yang ramah mesin pencari. Contoh: `"elektronik"`, `"fashion"`. Dibangkitkan dari `name`. |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Menandakan apakah kategori masih aktif. Kategori yang dinonaktifkan (`false`) tidak akan ditampilkan kepada pengguna di sisi frontend. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu saat baris data pertama kali dibuat. Nilai ini tidak boleh diubah setelah pencatatan awal. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu terakhir kali baris data diperbarui. Diperbarui otomatis setiap ada perubahan data. |

---

### 4.2 Tabel `products`

**Deskripsi:**
Menyimpan master data seluruh produk yang tersedia di platform. Setiap produk memiliki identitas unik, deskripsi, gambar, harga normal, dan harus dikaitkan dengan satu kategori. Tabel ini adalah sumber referensi utama bagi service lain (`order-service`, `live-service`) untuk mengetahui informasi dasar suatu produk.

> **Penting:** Tabel ini hanya menyimpan harga **normal**. Harga flash sale bukan tanggung jawab `catalog-service` dan tidak boleh disimpan di sini.

| Kolom | Tipe Data | Constraint | Deskripsi |
|-------|-----------|-----------|-----------|
| `id` | `UUID` | `PK`, `NOT NULL` | Identifikasi unik setiap produk. Dibangkitkan secara otomatis oleh sistem menggunakan UUID v4. Nilai ini digunakan oleh service lain (`stock-service`, `order-service`, `live-service`) sebagai referensi produk. |
| `category_id` | `UUID` | `FK → categories.id`, `NOT NULL` | Referensi ke kategori tempat produk ini tergabung. Setiap produk wajib berada dalam satu kategori. |
| `name` | `VARCHAR(255)` | `NOT NULL` | Nama produk yang ditampilkan kepada pengguna. Contoh: `"Smartphone XYZ 128GB"`. |
| `description` | `TEXT` | `NULLABLE` | Deskripsi lengkap produk yang mencakup spesifikasi, keunggulan, atau informasi relevan lainnya. Mendukung konten panjang. |
| `image_url` | `VARCHAR(500)` | `NULLABLE` | URL menuju gambar utama produk yang disimpan pada layanan penyimpanan file (misalnya object storage). Jika kosong, frontend menggunakan gambar placeholder. |
| `normal_price` | `DECIMAL(15,2)` | `NOT NULL`, `CHECK >= 0` | Harga jual normal produk dalam satuan mata uang lokal (Rupiah). Nilai ini dipakai oleh `order-service` ketika tidak ada flash sale aktif. Tidak boleh bernilai negatif. |
| `sku` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` | Kode unik yang mengidentifikasi produk dari perspektif inventori (Stock Keeping Unit). Contoh: `"SKU-SMRT-XYZ-128"`. |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Menandakan apakah produk masih aktif dijual. Produk yang dinonaktifkan (`false`) tidak akan muncul pada hasil pencarian maupun halaman live shopping. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu saat data produk pertama kali dibuat. Tidak boleh diubah. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Waktu terakhir kali data produk diperbarui. Diperbarui otomatis oleh sistem. |

---

## 5. Relationship Explanation

### `categories` → `products` (One-to-Many)

```
categories ||--o{ products
```

| Aspek | Keterangan |
|-------|-----------|
| **Jenis Relasi** | One-to-Many (`1` kategori memiliki `0` atau lebih produk) |
| **Foreign Key** | `products.category_id` → `categories.id` |
| **Kardinalitas** | Satu kategori dapat memiliki banyak produk. Setiap produk hanya boleh berada dalam satu kategori. |
| **Nullable** | `category_id` bersifat `NOT NULL` — produk wajib terhubung ke satu kategori. |
| **On Delete** | Kategori tidak dapat dihapus selama masih memiliki produk yang aktif. Penghapusan kategori harus dilakukan setelah semua produk di dalamnya dipindahkan atau dinonaktifkan. |

---

## 6. Design Notes

### DN-01: UUID sebagai Primary Key
Semua primary key menggunakan tipe `UUID` (bukan `integer` auto-increment). Alasannya:
- Aman untuk sistem terdistribusi — ID tidak berurutan sehingga tidak mudah ditebak.
- Tidak bergantung pada sekuens database, sehingga ID dapat dibangkitkan di sisi aplikasi sebelum data disimpan.
- Konsisten dengan service lain yang juga menggunakan UUID.

### DN-02: Tidak Ada Kolom Stok di Tabel `products`
Kolom seperti `stock`, `available_stock`, atau `reserved_stock` **tidak boleh ada** di tabel `products`. Ketersediaan stok merupakan domain eksklusif `stock-service`. Menyimpan stok di `catalog_db` akan menciptakan duplikasi data dan potensi inkonsistensi antar service.

### DN-03: `normal_price` sebagai Representasi Harga di `catalog-service`
`catalog-service` hanya mengenal satu harga: **harga normal**. Ketika `order-service` membutuhkan harga flash sale, ia harus menanyakannya langsung ke `live-service`, bukan ke `catalog-service`. Ini menjaga `catalog-service` tetap sederhana dan tidak bergantung pada konteks sesi live.

### DN-04: Soft Delete melalui `is_active`
Baik `categories` maupun `products` menggunakan kolom `is_active` sebagai mekanisme *soft delete*. Data tidak dihapus secara fisik dari database untuk menjaga integritas referensial dan memungkinkan audit historis. Service lain yang mereferensikan `product_id` tidak perlu khawatir kehilangan data referensi karena penghapusan fisik.

### DN-05: `sku` sebagai Identifikasi Operasional
Kolom `sku` pada tabel `products` digunakan sebagai kode identifikasi dari perspektif operasional bisnis (inventori, gudang). Berbeda dengan `id` (UUID) yang digunakan untuk komunikasi antar service, `sku` adalah kode yang dapat dibaca manusia dan biasanya ditetapkan oleh tim gudang atau penjual.

### DN-06: `image_url` Bukan Binary Data
Gambar produk tidak disimpan langsung di database. Kolom `image_url` hanya menyimpan URL menuju file gambar yang tersimpan pada layanan penyimpanan eksternal (seperti object storage). Ini menjaga ukuran database tetap kecil dan performa query tetap optimal.

### DN-07: Batasan Akses
Tidak ada service lain yang diizinkan untuk:
- Membaca data langsung dari `catalog_db`.
- Menulis atau mengubah data di `catalog_db`.

Semua akses harus melalui endpoint REST yang disediakan oleh `catalog-service`. Ini adalah penerapan dari prinsip **Database per Service** pada arsitektur microservices.
