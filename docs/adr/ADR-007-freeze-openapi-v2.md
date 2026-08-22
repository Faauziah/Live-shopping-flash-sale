# ADR-007: Membekukan Kontrak API ke v2

## Konteks
Tim mobile membangun aplikasi langsung di atas kontrak API.
Perubahan breaking seperti mengganti nama field setelah coding dimulai
menyebabkan bug diam-diam pada klien yang sudah rilis.

## Keputusan
Kontrak dinaikkan ke versi 2.0.0 dan dibekukan.
Setelah pembekuan, hanya perubahan aditif yang boleh masuk, seperti:
- menambah endpoint baru,
- menambah field opsional baru,
- menambah response code baru yang tidak memecahkan klien lama.

Perubahan berikut dilarang:
- mengganti nama field lama,
- menghapus endpoint atau field,
- mengubah tipe data yang sudah dipakai klien.

## Konsekuensi
- (+) Tim mobile dapat mengembangkan fitur dengan kontrak stabil.
- (+) Integrasi antar layanan lebih cepat karena bentuk data tidak bergerak.
- (+) Perdebatan bentuk payload selesai sebelum implementasi aplikasi.
- (-) Kebutuhan baru harus diakomodasi secara aditif, kadang menghasilkan payload kurang rapi.
- (-) Utang desain bisa bertahan lebih lama karena kompatibilitas mundur harus dijaga.
