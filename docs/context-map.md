# Context Map - Live Shopping & Flash Sale

```mermaid
flowchart LR
    mobile[Mobile App]
    gateway[API Gateway :8080]

    catalog[catalog-service]
    stock[stock-service]
    order[order-service]
    live[live-service]
    broker[(Message Broker)]

    mobile -->|REST| gateway

    gateway -->|GET /catalog| catalog
    gateway -->|GET /live/sessions/active| live
    gateway -->|GET /live/flash-sales/active| live
    gateway -->|POST /orders| order
    gateway -->|POST /payments| order

    order -->|REST cek produk| catalog
    order -->|REST cek flash sale aktif| live
    order -->|REST reserve/commit/release| stock

    live -->|flash_sale.started| broker
    live -->|flash_sale.ended| broker
    order -->|order.created| broker
    stock -->|stock.reserved| broker

    broker --> order
    broker --> stock
```

## Catatan

- Panah REST menunjukkan komunikasi sinkron.
- Panah ke broker menunjukkan event asinkron.
- stock-service tetap menjadi pemilik tunggal data stok.
