# ADR-003: Database per Service

## Konteks
Sistem terdiri dari empat bounded context: catalog, stock, order, dan live.
Setiap context perlu berkembang, di-scale, dan diproteksi secara independen.
Jika semua service berbagi satu database, perubahan skema pada satu domain mudah
merusak domain lain dan mengunci deployment tim.

## Keputusan
Setiap service memiliki database sendiri:
- catalog-service -> catalog_db
- stock-service -> stock_db
- order-service -> order_db
- live-service -> live_db

Akses lintas data hanya boleh melalui API resmi atau event broker, bukan query langsung
ke database service lain.

## Konsekuensi
- (+) Isolasi domain lebih kuat, kepemilikan data jelas.
- (+) Tiap service bisa scale dan deploy mandiri.
- (+) Risiko coupling skema antar tim berkurang.
- (-) Tidak bisa join lintas service langsung di database.
- (-) Konsistensi lintas domain perlu orkestrasi API/event yang lebih disiplin.
- (-) Operasional observability dan tracing lebih kompleks karena data tersebar.
