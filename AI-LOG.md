# AI-LOG

## 2026-08-22

### Penolakan 1: Rename field kontrak beku
- Usulan AI yang ditolak: mengganti field `total` menjadi `totalHarga`.
- Alasan penolakan: kontrak v2 sudah dibekukan, rename field bersifat breaking untuk mobile.
- Tindakan pengganti: mempertahankan field `total`; jika perlu detail tambahan, ditambah field baru opsional secara aditif.

### Penolakan 2: Kontrak hanya 200/201
- Usulan AI yang ditolak: endpoint cukup dengan response sukses saja.
- Alasan penolakan: domain ini punya sumber daya rebutan dan rate limit, sehingga backend perlu bentuk resmi untuk menolak.
- Tindakan pengganti: menambahkan response `409` (konflik stok/status) dan `429` (terlalu banyak permintaan) dengan `Retry-After`.

### Penolakan 3: Error format tidak konsisten
- Usulan AI yang ditolak: respons galat bebas tanpa struktur baku.
- Alasan penolakan: mobile butuh cara seragam menangani galat lintas endpoint.
- Tindakan pengganti: seluruh galat memakai bentuk `error.code` dan `error.message`.
