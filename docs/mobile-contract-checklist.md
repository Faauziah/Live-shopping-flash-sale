# Lapisan 3 - Mobile Contract Checklist

Dokumen ini memastikan aplikasi mobile tidak menyimpang dari kontrak beku pada API v2.
Sumber kebenaran tunggal: openapi-final/openapi.yaml.

## 1) Mapping layar ke endpoint kontrak

| Layar Mobile | Tujuan | Endpoint Kontrak | Metode |
|---|---|---|---|
| Home Live Shopping | Menampilkan sesi live aktif | /live/sessions/active | GET |
| Katalog Produk | Menampilkan produk berpaginasi | /catalog | GET |
| Flash Sale Aktif | Menampilkan promo berpaginasi | /live/flash-sales/active | GET |
| Checkout / Buat Pesanan | Membuat order dan reservasi stok | /orders | POST |
| Pembayaran | Menyelesaikan pembayaran order | /payments | POST |

## 2) Aturan parsing respons yang wajib

- Endpoint list wajib membaca amplop: data, page, limit, total.
- Klien tidak boleh menebak field di luar schema.
- Error wajib dibaca dari error.code dan error.message.

## 3) Aturan penanganan galat

- 409: tampilkan status konflik bisnis (stok habis, order tidak valid, dll).
- 429: baca header Retry-After, lalu jeda retry sesuai detik dari server.
- Dilarang menganggap semua non-2xx sebagai pesan bebas.

## 4) Aturan pembekuan kontrak

- Tidak boleh rename field lama (contoh: total -> totalHarga).
- Tidak boleh hapus endpoint/field yang sudah dipakai klien.
- Jika ada kebutuhan baru: tambah field/endpoint baru secara aditif.

## 5) Checklist verifikasi sebelum demo

- [ ] Semua layar hanya memanggil endpoint yang ada di paths.
- [ ] Semua model mobile hanya memakai field yang ada di schemas.
- [ ] Semua endpoint kritis sudah ditangani untuk 409.
- [ ] Semua endpoint kritis sudah ditangani untuk 429 + Retry-After.
- [ ] Pagination pada daftar berjalan memakai page dan limit.
- [ ] Tidak ada field rename breaking setelah kontrak v2 dibekukan.
