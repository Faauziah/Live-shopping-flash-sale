# Daftar Endpoint Kritis Untuk Uji Beban

Dokumen ini menjadi acuan lapisan berikutnya untuk menentukan target load test.
Base URL lokal saat docker-compose berjalan: http://localhost:8080

## Endpoint Kritis

| Prioritas | Endpoint | Metode | Alasan kritis | Respons penting untuk divalidasi |
|---|---|---|---|---|
| P0 | /orders | POST | Jalur rebutan stok, paling rentan race condition/overselling | 201, 409, 429 |
| P0 | /payments | POST | Menyelesaikan transaksi dari order pending, sensitif lonjakan checkout | 200, 409, 429 |
| P1 | /catalog | GET | Endpoint list utama, dipanggil masif oleh klien | 200, 429 |
| P1 | /live/flash-sales/active | GET | Trafik tinggi saat promo live berjalan | 200, 429 |
| P2 | /live/sessions/active | GET | Menentukan status room live sebelum belanja | 200, 404, 429 |

## Skenario Uji Beban yang Disarankan

1. Spike test pada POST /orders untuk melihat proporsi 201 vs 409 saat kontensi tinggi.
2. Stress test gabungan GET /catalog dan GET /live/flash-sales/active saat flash sale dimulai.
3. Soak test pada POST /payments untuk kestabilan throughput selama periode lebih panjang.
4. Verifikasi rate limit: endpoint kritis harus bisa mengembalikan 429 dan header Retry-After.

## Catatan Kontrak

- Endpoint list wajib diuji dengan query page dan limit.
- Format galat harus konsisten: error.code dan error.message.
- Kontrak v1 berada di openapi.yaml dan dipakai oleh mock service compose saat ini.
- Jika squad ingin menguji kontrak beku v2, ganti mount compose ke openapi-final/openapi.yaml.
