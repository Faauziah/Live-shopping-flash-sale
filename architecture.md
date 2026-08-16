# Live Shopping & Flash Sale — Architecture

## 1. Overview

Sistem **Live Shopping & Flash Sale** menggunakan arsitektur **microservices** untuk menangani transaksi dengan traffic tinggi dan stok terbatas.

Sistem terdiri dari empat microservice utama:

| Service | Tanggung Jawab |
|---|---|
| `catalog-service` | Mengelola produk, kategori, dan harga normal |
| `stock-service` | Mengelola stok, reservasi, commit, dan release |
| `order-service` | Mengelola pesanan dan status transaksi |
| `live-service` | Mengelola live session dan flash sale |

---

## 2. System Architecture

![System Architecture](architecture.png)

Arsitektur sistem menggunakan **API Gateway** sebagai pintu masuk pengguna menuju microservice.

Setiap service memiliki database sendiri dan tidak mengakses database service lain secara langsung.

Komunikasi antar-service menggunakan:

- **REST API** untuk proses yang membutuhkan respons langsung.
- **Message Broker** untuk komunikasi asynchronous berbasis event.

---

## 3. Microservices

### `catalog-service`

Bertanggung jawab terhadap master data produk.

- Produk
- Kategori
- Harga normal

Service lain mengambil informasi produk melalui API `catalog-service`.

### `stock-service`

Bertanggung jawab terhadap seluruh proses stok.

- Available stock
- Reserved stock
- Sold stock
- Reservation
- Commit
- Release

`stock-service` menjadi **single source of truth** untuk data stok.

### `order-service`

Bertanggung jawab terhadap siklus hidup pesanan.

- Membuat order
- Menyimpan order item
- Menyimpan price snapshot
- Mengelola status order
- Meminta reservasi stok

### `live-service`

Bertanggung jawab terhadap aktivitas live shopping.

- Live session
- Featured product
- Flash sale
- Flash sale price
- Waktu mulai dan berakhir flash sale

---

## 4. Database Architecture

Setiap microservice memiliki database sendiri menggunakan pola **Database per Service**.

| Service | Database | Data Utama |
|---|---|---|
| `catalog-service` | `catalog_db` | Products, Categories |
| `stock-service` | `stock_db` | Stocks, Reservations |
| `order-service` | `order_db` | Orders, Order Items |
| `live-service` | `live_db` | Live Sessions, Featured Products, Flash Sales |

Database antar-service tidak diakses secara langsung.

Pertukaran data dilakukan melalui **API atau event**.

---

## 5. Entity Relationship Diagrams

### Catalog Service

![Catalog ERD](erd/catalog-erd.png)

ERD `catalog-service` menggambarkan hubungan data **produk, kategori, dan harga normal**.

### Stock Service

![Stock ERD](erd/stock-erd.png)

ERD `stock-service` menggambarkan data **stok dan reservasi** untuk mengontrol ketersediaan produk.

### Order Service

![Order ERD](erd/order-erd.png)

ERD `order-service` menggambarkan data **order dan order item**, termasuk **price snapshot** ketika order dibuat.

### Live Service

![Live ERD](erd/live-erd.png)

ERD `live-service` menggambarkan hubungan **live session, featured product, dan flash sale**.

---

## 6. Communication Pattern

Sistem menggunakan dua pola komunikasi utama:

### Synchronous Communication

**REST API** digunakan ketika service membutuhkan respons secara langsung.

Contoh proses komunikasi saat pembuatan order:

```text
order-service
      |
      +----> catalog-service
      |
      +----> live-service
      |
      +----> stock-service
```

Contoh reservasi stok:

```text
order-service
      |
      | POST /reserve
      v
stock-service
      |
      +---- 200 OK ------> Reservasi berhasil
      |
      +---- 409 Conflict -> Stok tidak cukup
```

### Asynchronous Communication

**Message Broker** digunakan untuk menyampaikan event antar-service tanpa harus menunggu respons langsung.

Contoh:

```text
live-service
      |
      | flash_sale.started
      v
Message Broker
      |
      +----> order-service
      |
      +----> stock-service
```

Event utama yang digunakan:

| Event | Publisher | Tujuan |
|---|---|---|
| `flash_sale.started` | `live-service` | Memberitahu flash sale dimulai |
| `flash_sale.ended` | `live-service` | Memberitahu flash sale berakhir |
| `order.created` | `order-service` | Memberitahu order dibuat |
| `order.confirmed` | `order-service` | Memberitahu order dikonfirmasi |
| `order.cancelled` | `order-service` | Memberitahu order dibatalkan |
| `stock.reserved` | `stock-service` | Memberitahu stok berhasil direservasi |
| `stock.released` | `stock-service` | Memberitahu stok dikembalikan |

---

## 7. Data Ownership

Setiap data hanya dimiliki oleh satu service.

Service lain yang membutuhkan data tersebut harus mengaksesnya melalui API atau event.

| Data | Pemilik |
|---|---|
| Product | `catalog-service` |
| Category | `catalog-service` |
| Normal Price | `catalog-service` |
| Live Session | `live-service` |
| Featured Product | `live-service` |
| Flash Sale | `live-service` |
| Flash Sale Price | `live-service` |
| Available Stock | `stock-service` |
| Reserved Stock | `stock-service` |
| Sold Stock | `stock-service` |
| Reservation | `stock-service` |
| Order | `order-service` |
| Order Item | `order-service` |
| Order Status | `order-service` |
| Price Snapshot | `order-service` |

**Price snapshot** disimpan oleh `order-service` ketika order dibuat agar harga order tidak berubah meskipun flash sale telah berakhir.

---

## 8. Stock Reservation

Stok menggunakan pola **Reserve–Commit–Release**.

```text
                Reserve
                   |
                   v
Available ------> Reserved
                   |
             +-----+-----+
             |           |
           Commit      Release
             |           |
             v           v
           Sold       Available
```

### Reserve

Ketika pengguna membuat order, stok dikunci terlebih dahulu.

```text
available -= quantity
reserved  += quantity
```

### Commit

Jika pembayaran berhasil, reservasi dikonfirmasi.

```text
reserved -= quantity
sold     += quantity
```

### Release

Jika order dibatalkan atau timeout, stok dikembalikan.

```text
reserved  -= quantity
available += quantity
```

---

## 9. Anti-Overselling

`stock-service` menjadi komponen utama untuk mencegah overselling.

Reservasi stok harus dilakukan secara **atomic** menggunakan transaksi database.

Konsep dasarnya:

```text
BEGIN TRANSACTION

Lock stock row

Check available_stock >= requested_quantity

IF stock tersedia:
    Kurangi available_stock
    Tambah reserved_stock
    Buat reservation
    COMMIT

ELSE:
    ROLLBACK
    Return 409 Conflict
```

Dengan mekanisme tersebut, dua pengguna tidak dapat menggunakan stok yang sama secara bersamaan.

### Contoh

Misalnya tersedia:

```text
Stok awal = 1 unit
```

Dua pengguna melakukan pembelian secara bersamaan:

```text
User A ----\
            \
             > stock-service
            /
User B ----/
```

`stock-service` memproses reservasi secara atomic.

```text
User A -> Reserve 1 -> BERHASIL
User B -> Reserve 1 -> GAGAL
```

Hasil akhirnya:

```text
available_stock = 0
reserved_stock  = 1
```

Sehingga stok tidak menjadi negatif dan tidak terjadi **overselling**.

---

## 10. Idempotency

Operasi penting harus bersifat **idempotent** agar request yang sama tidak menyebabkan transaksi ganda.

### Reserve

`order_id` digunakan sebagai idempotency key.

```text
order_id = ORD-001

Reserve ORD-001
    |
    +---- berhasil

Reserve ORD-001 lagi
    |
    +---- tidak membuat reservasi baru
```

Jika request yang sama dikirim kembali, `stock-service` mengembalikan hasil reservasi sebelumnya tanpa mengurangi stok untuk kedua kalinya.

### Commit dan Release

`reservation_id` digunakan untuk memastikan operasi tidak diproses dua kali.

```text
reservation_id = RSV-001

Commit RSV-001
    |
    +---- berhasil

Commit RSV-001 lagi
    |
    +---- tidak memproses stok kembali
```

Dengan idempotency, retry akibat timeout atau masalah jaringan tidak menyebabkan:

- Reservasi ganda
- Double commit
- Double release
- Stok berkurang lebih dari satu kali

## 11. Flash Sale Purchase Flow

Alur pembelian produk flash sale dimulai ketika pengguna menekan tombol **Beli**.

```text
User
 |
 | Beli Produk
 v
API Gateway
 |
 v
order-service
 |
 +----> catalog-service
 |       |
 |       +---- Validasi produk
 |
 +----> live-service
 |       |
 |       +---- Cek flash sale
 |
 +----> stock-service
         |
         +---- Reserve Stock
                  |
                  +---- Berhasil
                  |
                  v
             Create Order
                  |
                  v
               PENDING
                  |
             +----+----+
             |         |
          Payment    Timeout
             |         |
             v         v
          Commit     Release
             |         |
             v         v
        CONFIRMED   CANCELLED
```

Jika flash sale aktif, `order-service` menggunakan harga flash sale dari `live-service`.

Jika flash sale tidak aktif, sistem menggunakan harga normal dari `catalog-service`.

Setelah harga dan produk divalidasi, `order-service` meminta `stock-service` melakukan reservasi stok.

Jika stok tersedia, order dibuat dengan status `PENDING`.

---

## 12. Concurrency Handling

Sistem harus mampu menangani banyak pengguna yang melakukan pembelian secara bersamaan.

Contoh:

```text
Stok produk = 50 unit

10.000 pengguna
       |
       v
order-service
       |
       v
stock-service
       |
       v
Atomic Reservation
       |
       +---- 50 berhasil
       |
       +---- Sisanya ditolak
```

`stock-service` memastikan setiap permintaan reservasi diproses secara **atomic**.

Dengan demikian, meskipun banyak pengguna melakukan pembelian secara bersamaan, jumlah stok yang berhasil direservasi tidak boleh melebihi stok yang tersedia.

Kondisi yang harus selalu terpenuhi:

```text
sold_stock <= total_stock
```

dan:

```text
available_stock >= 0
```

---

## 13. Anti-Overselling Strategy

Pencegahan overselling dilakukan terutama pada `stock-service`.

Strategi yang digunakan:

1. **Atomic transaction**
2. **Row-level locking**
3. **Database constraint**
4. **Reservation timeout**
5. **Rate limiting**

Contoh proses reservasi:

```text
Request
   |
   v
stock-service
   |
   v
Lock Stock Row
   |
   v
Check Available Stock
   |
   +---- Stok tidak cukup
   |          |
   |          v
   |      409 Conflict
   |
   +---- Stok cukup
              |
              v
        Reserve Stock
              |
              v
           Success
```

Reservasi stok dilakukan dalam transaksi database.

Konsep sederhananya:

```text
BEGIN TRANSACTION

Lock stock row

Check available_stock >= requested_quantity

IF stock tersedia:
    Kurangi available_stock
    Tambah reserved_stock
    Buat reservation
    COMMIT

ELSE:
    ROLLBACK
    Return 409 Conflict
```

Dengan mekanisme tersebut, dua transaksi tidak dapat menggunakan unit stok yang sama secara bersamaan.

---

## 14. Reservation Timeout

Reservasi tidak boleh mengunci stok tanpa batas waktu.

Setiap reservasi memiliki waktu kedaluwarsa.

```text
Reservation dibuat
       |
       v
     PENDING
       |
       +----------+
       |          |
   Pembayaran   Timeout
       |          |
       v          v
    COMMIT      EXPIRE
       |          |
       v          v
     SOLD      RELEASE
                  |
                  v
             AVAILABLE
```

Contoh:

```text
Reservation TTL = 10 menit
```

Jika pengguna tidak menyelesaikan pembayaran dalam batas waktu tersebut, reservasi akan dianggap `EXPIRED`.

Stok kemudian dikembalikan:

```text
reserved_stock  -= quantity
available_stock += quantity
```

Dengan demikian, stok yang sebelumnya terkunci dapat kembali digunakan oleh pengguna lain.

---

## 15. Order Lifecycle

Order memiliki beberapa status utama:

```text
             PENDING
             /     \
            /       \
           v         v
     CONFIRMED    CANCELLED
           
             |
             v
          EXPIRED
```

### PENDING

Order telah dibuat dan stok berhasil direservasi.

### CONFIRMED

Pembayaran berhasil dan reservasi stok telah di-commit.

### CANCELLED

Order dibatalkan dan stok yang telah direservasi dikembalikan.

### EXPIRED

Batas waktu pembayaran telah habis sehingga reservasi otomatis dilepaskan.

Alur sederhananya:

```text
Create Order
     |
     v
  PENDING
     |
     +---- Payment berhasil ----> CONFIRMED
     |
     +---- Cancel -------------> CANCELLED
     |
     +---- Timeout ------------> EXPIRED
```

---

## 16. Failure Handling

Sistem harus mampu menangani kegagalan pada setiap service.

| Kondisi | Penanganan |
|---|---|
| `catalog-service` tidak merespons | Order tidak dibuat |
| `live-service` tidak merespons | Flash sale tidak digunakan |
| `stock-service` tidak merespons | Reservasi tidak dilakukan |
| Pembayaran gagal | Stok di-release |
| Order timeout | Reservasi di-expire |
| Message Broker gagal | Event dapat dikirim ulang |
| `order-service` restart | Order `PENDING` dapat diproses kembali setelah recovery |

Tujuan utama failure handling adalah mencegah kegagalan satu service menyebabkan data stok menjadi tidak konsisten.

Contohnya, jika pembayaran gagal:

```text
Payment Failed
      |
      v
order-service
      |
      | release reservation
      v
stock-service
      |
      v
Stock Returned
```

---

## 17. Event Reliability

Komunikasi asynchronous menggunakan Message Broker.

Agar event tidak hilang ketika terjadi kegagalan, sistem dapat menggunakan pola **Outbox**.

Alurnya:

```text
order-service
      |
      +---- Simpan Order
      |
      +---- Simpan Event
              |
              v
          Outbox Table
              |
              v
        Message Broker
              |
              v
          Subscribers
```

Order dan event disimpan dalam transaksi database yang sama.

Contohnya ketika order dibuat:

```text
1. Simpan order
2. Simpan event order.created
3. Commit transaction
4. Outbox process mengirim event ke Message Broker
```

Jika Message Broker sedang tidak tersedia, event tetap berada di Outbox dan dapat dikirim kembali ketika broker tersedia.

---

## 18. Scalability

Microservice dapat dikembangkan dan di-scale secara independen.

Pada saat flash sale, `order-service` dan `stock-service` dapat menerima traffic yang sangat tinggi.

Contoh horizontal scaling:

```text
                    API Gateway
                         |
             +-----------+-----------+
             |           |           |
             v           v           v
          Order-1     Order-2     Order-3
             |           |           |
             +-----------+-----------+
                         |
                         v
                  Stock Service
                         |
                         v
                      stock_db
```

Strategi scalability yang dapat digunakan:

- Horizontal scaling
- Load balancing
- Connection pooling
- Caching
- Queue
- Database optimization

Walaupun `stock-service` memiliki beberapa instance, seluruh instance tetap menggunakan sumber data stok yang sama.

`stock-service` tetap menjadi **single source of truth** untuk stok.

---

## 19. Consistency

Sistem menggunakan model consistency yang berbeda sesuai kebutuhan.

| Data / Proses | Consistency Model |
|---|---|
| Reserve stock | Strong |
| Commit stock | Strong |
| Release stock | Strong |
| Validasi produk | Synchronous |
| Flash sale event | Eventual |
| Order notification | Eventual |

### Strong Consistency

Operasi stok menggunakan **strong consistency** karena data stok harus selalu akurat.

Operasi berikut harus diproses secara konsisten:

```text
Reserve
Commit
Release
```

Tujuannya adalah mencegah kondisi seperti:

```text
available_stock < 0
```

atau:

```text
sold_stock > total_stock
```

### Eventual Consistency

Event yang dikirim melalui Message Broker dapat diterima oleh subscriber dengan sedikit keterlambatan.

Contoh:

```text
order-service
      |
      | order.confirmed
      v
Message Broker
      |
      +----> Service A
      |
      +----> Service B
```

Service A dan Service B tidak harus menerima event pada waktu yang sama.

---

## 20. Observability & Security

### Observability

Observability digunakan untuk mengetahui kondisi sistem dan membantu proses debugging.

Tiga komponen utama yang digunakan adalah logging, metrics, dan distributed tracing.

### Logging

Setiap service mencatat aktivitas penting seperti:

```text
stock.reserved
stock.released
order.created
order.confirmed
order.cancelled
flash_sale.started
flash_sale.ended
```

Contoh informasi yang dapat dicatat:

```text
timestamp
service
event
product_id
order_id
quantity
duration
```

### Metrics

Metric yang dapat digunakan untuk memantau sistem:

```text
reserve_requests_per_second
reserve_success_rate
order_created_per_second
available_stock
reservation_timeout_count
```

Metric tersebut membantu mengetahui beban sistem dan kondisi stok selama flash sale.

### Correlation ID

Setiap request dapat memiliki `correlation-id` untuk melacak perjalanan request antar-service.

```text
User
 |
 v
order-service
 |
 +----> catalog-service
 |
 +----> live-service
 |
 +----> stock-service

correlation-id: trace-001
```

Dengan `correlation-id`, satu transaksi dapat ditelusuri melalui log dari beberapa service.

### Security

Keamanan sistem dirancang melalui beberapa lapisan:

| Aspek | Pendekatan |
|---|---|
| Authentication | JWT melalui API Gateway |
| Authorization | Validasi hak akses pada service |
| Rate Limiting | Membatasi jumlah request pengguna |
| Input Validation | Validasi input pada setiap service |
| HTTPS | Komunikasi eksternal menggunakan HTTPS |
| Secret Management | Credential menggunakan environment variable |
| Audit Logging | Mencatat operasi reserve, commit, dan release |

Implementasi keamanan secara penuh dilakukan pada tahap implementasi sistem.