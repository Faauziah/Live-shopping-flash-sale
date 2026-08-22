# ADR-001: Semua daftar wajib paginasi page/limit

## Konteks
Aplikasi mobile memuat daftar produk dan flash sale pada jaringan yang tidak selalu stabil.
Mengembalikan seluruh data sekaligus membuat payload besar, boros kuota, dan sulit dijaga
konsistensinya saat traffic melonjak.

## Keputusan
Setiap endpoint daftar wajib menerima `page` (mulai 1) dan `limit` (default 20, maksimum 100),
dan membalas dalam amplop konsisten `{ data, page, limit, total }`.

Endpoint yang terdampak langsung:
- GET /catalog
- GET /live/flash-sales/active

## Konsekuensi
- (+) Respons lebih kecil dan stabil untuk mobile.
- (+) Uji beban bisa memakai ukuran halaman tetap.
- (-) Klien harus menangani perpindahan halaman.
- (-) Menyediakan `total` bisa menambah biaya query hitung.
