# Live Shopping & Flash Sale — Sistem Microservices

> Rancangan sistem e-commerce berbasis microservices untuk menangani skenario live shopping dan flash sale dengan traffic tinggi, stok terbatas, dan pembelian secara bersamaan.

---

## 📌 Deskripsi Singkat

**Live Shopping & Flash Sale** merupakan project studi kasus yang berfokus pada perancangan arsitektur microservices untuk sistem e-commerce.

Skenario utama adalah ketika sebuah produk memiliki stok terbatas dan ditawarkan melalui **flash sale** selama periode tertentu. Ribuan pengguna dapat melakukan pembelian pada waktu yang hampir bersamaan.

Permasalahan utama yang ingin ditangani adalah:

- Race condition
- Overselling
- Reservasi stok
- Konsistensi data
- Traffic tinggi
- Kegagalan sebagian service

---

## 🏗️ Arsitektur Sistem

Sistem terdiri dari empat microservice utama:

| Service | Tanggung Jawab |
|---|---|
| `catalog-service` | Produk, kategori, dan harga normal |
| `stock-service` | Stok, reservasi, commit, dan release |
| `order-service` | Pesanan dan status transaksi |
| `live-service` | Live session dan flash sale |

Setiap service memiliki database sendiri dan berkomunikasi melalui **REST API** maupun **event asynchronous**.

---

## 🖼️ System Architecture

![System Architecture](architecture.png)

Penjelasan lengkap mengenai arsitektur, komunikasi antar-service, data ownership, database, concurrency, dan strategi anti-overselling dapat dilihat pada:

👉 [Architecture Documentation](architecture.md)

---

## 🗂️ Entity Relationship Diagram

Setiap microservice memiliki database dan ERD masing-masing.

### Catalog Service

![Catalog ERD](erd/catalog-erd.png)

### Stock Service

![Stock ERD](erd/stock-erd.png)

### Order Service

![Order ERD](erd/order-erd.png)

### Live Service

![Live ERD](erd/live-erd.png)

---

## Fokus Project

Project ini untuk tahap awal berfokus pada **perancangan arsitektur sistem**, bukan implementasi aplikasi secara penuh.

Fokus utama:

- Microservices Architecture
- Database per Service
- Data Ownership
- Synchronous Communication
- Asynchronous Communication
- Stock Reservation
- Concurrency Handling
- Anti-Overselling
- Idempotency
- Fault Handling

---

## Prinsip Arsitektur

Beberapa prinsip utama yang digunakan:

1. **Database per Service**  
   Setiap service memiliki database sendiri.

2. **Single Source of Truth**  
   `stock-service` menjadi satu-satunya pemilik dan pengelola data stok.

3. **Reserve–Commit–Release**  
   Stok di-reserve ketika order dibuat, di-commit ketika pembayaran berhasil, dan di-release ketika order dibatalkan atau timeout.

4. **Atomic Transaction**  
   Operasi stok harus dilakukan secara atomik untuk mencegah race condition dan overselling.

5. **Synchronous & Asynchronous Communication**  
   REST digunakan untuk proses yang membutuhkan respons langsung, sedangkan event digunakan untuk komunikasi asynchronous.

---

## Struktur Project

```text
live-shopping-flash-sale/
│
├── README.md
├── architecture.md
├── architecture.png
│
└── erd/
    ├── catalog-erd.png
    ├── stock-erd.png
    ├── order-erd.png
    └── live-erd.png
```

---

## Status Project

**Current Status: Architecture Design**

Tahapan project:

- [x] Problem Definition
- [x] Architectural Goals
- [x] Microservices Design
- [x] Data Ownership
- [x] Database per Service
- [x] ERD Design
- [x] Communication Pattern
- [x] Concurrency Strategy
- [x] Anti-Overselling Strategy
- [ ] Implementation
- [ ] Testing
- [ ] Deployment

---

## Dokumentasi

Dokumentasi utama project:

| Dokumen | Keterangan |
|---|---|
| `README.md` | Gambaran umum project |
| `architecture.md` | Rancangan arsitektur sistem |
| `architecture.png` | Diagram arsitektur sistem |
| `erd/catalog-erd.png` | ERD catalog-service |
| `erd/stock-erd.png` | ERD stock-service |
| `erd/order-erd.png` | ERD order-service |
| `erd/live-erd.png` | ERD live-service |

## Artefak Kontrak API

| Dokumen | Keterangan |
|---|---|
| `docker-compose.yml` | Menjalankan mock API gateway dari kontrak `openapi.yaml` di port 8080 |
| `docs/load-test-endpoints.md` | Daftar endpoint kritis sasaran uji beban lapisan berikutnya |
| `openapi.yaml` | Kontrak API v1 untuk lapisan Microservices |
| `openapi-final/openapi.yaml` | Kontrak API v2 yang dibekukan (hanya perubahan aditif) |
| `docs/context-map.md` | Context map antar service dalam Mermaid |
| `docs/mobile-contract-checklist.md` | Checklist Lapisan 3 agar mobile patuh kontrak beku |
| `docs/adr/ADR-001-pagination-page-limit.md` | ADR paginasi `page` dan `limit` |
| `docs/adr/ADR-003-database-per-service.md` | ADR database per service |
| `docs/adr/ADR-007-freeze-openapi-v2.md` | ADR pembekuan kontrak v2 |
| `AI-LOG.md` | Catatan saran AI yang ditolak beserta alasan |

---

## Catatan

Project ini masih berada pada tahap **perancangan arsitektur**.

Implementasi microservice, database, API, message broker, Docker, dan deployment akan dilakukan setelah rancangan arsitektur disetujui.