# 🚀 Cara Menjalankan Aplikasi

## Metode 1: Menggunakan Script Otomatis (Termudah) ⭐

Cukup jalankan script yang sudah disediakan:

```bash
./start-server.sh
```

Script ini akan:
- ✅ Memeriksa apakah Python3 terinstall
- ✅ Memeriksa apakah file-file penting ada
- ✅ Mencari port yang tersedia (8000, 8001, atau 8002)
- ✅ Menjalankan server secara otomatis
- ✅ Menampilkan semua URL yang bisa diakses

Setelah server berjalan, buka browser dan akses:
- **http://localhost:8000** (atau port yang ditampilkan)

Tekan **CTRL+C** untuk menghentikan server.

---

## Metode 2: Manual dengan Python

Jika ingin menjalankan manual:

```bash
cd /workspaces/Live-shopping-flash-sale
python3 -m http.server 8000
```

Kemudian buka: **http://localhost:8000**

---

## Metode 3: Menggunakan VS Code Live Server

1. Install extension **Live Server** di VS Code
2. Klik kanan pada file `index.html`
3. Pilih **"Open with Live Server"**

---

## 📱 Halaman yang Tersedia

- **/** atau **/index.html** - Halaman utama dengan daftar produk flash sale
- **/live.html** - Halaman live shopping
- **/login.html** - Halaman login
- **/register.html** - Halaman registrasi
- **/orders.html** - Halaman daftar pesanan
- **/profile.html** - Halaman profil user
- **/cart.html** - Halaman keranjang belanja
- **/checkout.html** - Halaman checkout
- **/business.html** - Dashboard untuk seller/business
- **/live-seller.html** - Live streaming untuk seller

---

## ⚠️ Catatan Penting

- **JANGAN** buka file HTML dengan double-click (akan error karena menggunakan protokol `file://`)
- **HARUS** menggunakan web server (salah satu metode di atas)
- Pastikan semua file JavaScript dan CSS ada di folder yang sama

---

## 🐛 Troubleshooting

### Port sudah digunakan?
Script akan otomatis mencari port alternatif (8001 atau 8002)

### Python3 tidak ditemukan?
Install Python3 terlebih dahulu:
```bash
# Ubuntu/Debian
sudo apt-get install python3

# macOS
brew install python3
```

### Error loading JSON?
Pastikan file `live-shopping-flash-sale-data.json` ada di folder yang sama dengan index.html

---

## 📞 Bantuan Lebih Lanjut

Jika masih ada masalah, cek:
1. Console browser (F12) untuk melihat error JavaScript
2. Terminal untuk melihat log server
3. Pastikan semua file ada di folder yang benar

Happy Shopping! 🛍️✨
