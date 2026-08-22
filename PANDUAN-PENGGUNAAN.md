# 🚀 Panduan Penggunaan - Radiate Live Shopping Flash Sale

## 📍 Akses Aplikasi
**URL Lokal:** http://localhost:8000

Server sudah berjalan dan siap digunakan!

---

## 🎯 Fitur Yang Tersedia

### 1️⃣ **Halaman Utama (index.html)**
✅ Tampilan 100 produk flash sale  
✅ Filter berdasarkan kategori (Beauty, Fashion, Elektronik, dll)  
✅ Filter berdasarkan status (Live, Akan Datang, Berakhir)  
✅ Live viewer count real-time  
✅ Countdown timer untuk produk LIVE  
✅ Tombol "Masuk" di navbar (jika belum login)  
✅ User menu dropdown (jika sudah login)  

### 2️⃣ **Halaman Login (login.html)**
✅ Form login dengan email & password  
✅ Remember me checkbox (sesi 30 hari)  
✅ Password toggle visibility  
✅ Link ke halaman registrasi  
✅ Tombol social login (UI only)  

### 3️⃣ **Halaman Registrasi (register.html)**
✅ Form lengkap dengan validasi  
✅ Password strength indicator  
✅ Validasi email & nomor telepon  
✅ Konfirmasi password  
✅ Checkbox syarat & ketentuan  

---

## 👤 Akun Demo

Untuk testing, gunakan akun demo yang sudah dibuat:

```
Email: demo@radiate.com
Password: demo123
```

---

## 🔐 Sistem Autentikasi

### Login
1. Klik tombol **"Masuk"** di navbar
2. Masukkan email dan password
3. Centang "Ingat saya" jika ingin sesi panjang
4. Klik tombol **"Masuk"**
5. Akan redirect ke halaman utama

### Registrasi
1. Di halaman login, klik **"Daftar sekarang"**
2. Isi form registrasi:
   - Nama lengkap (min 3 karakter)
   - Email (format valid)
   - Nomor telepon (08xxxxxxxxxx)
   - Password (min 8 karakter, lihat strength indicator)
   - Konfirmasi password
3. Centang syarat & ketentuan
4. Klik **"Daftar Sekarang"**
5. Akan redirect ke halaman login

### Setelah Login
- Navbar akan menampilkan nama user dan dropdown menu
- User dropdown berisi:
  - Profil Saya
  - Pesanan Saya
  - Keluar (Logout)

---

## 🛒 Fitur Proteksi

### Add to Cart (Perlu Login)
- Jika belum login dan klik produk → akan muncul notifikasi
- Sistem akan redirect ke halaman login
- Setelah login, bisa menambahkan produk ke keranjang

---

## 📱 Fitur Live Shopping

### Status Produk
- 🔴 **LIVE**: Produk sedang live dengan countdown timer
- 🟡 **AKAN DATANG**: Produk scheduled untuk flash sale
- ⚪ **BERAKHIR**: Flash sale sudah selesai

### Live Updates
- Viewer count update otomatis setiap 5 detik
- Stock update real-time (simulasi)
- Countdown timer untuk produk LIVE

### Interaksi Produk
1. Klik produk untuk melihat detail
2. Modal akan muncul dengan:
   - Gambar produk besar
   - Informasi lengkap (harga, diskon, stock)
   - Countdown timer (jika LIVE)
   - Size selector (untuk fashion)
   - Quantity selector
   - Tombol "Tambah ke Keranjang"

---

## 🎨 Navigasi

### Filter Kategori
- All, Beauty, Fashion, Elektronik, Olahraga
- Makanan, Rumah Tangga, Ibu & Anak, Aksesoris

### Filter Status
- Semua (tampilkan semua)
- Live Now (hanya yang sedang LIVE)
- Akan Datang (scheduled)
- Berakhir (sudah selesai)

---

## 💾 Data Storage

Semua data user disimpan di **localStorage browser**:
- User accounts
- Login sessions
- Shopping cart
- Favorites (future feature)

**Note:** Data akan hilang jika clear browser cache/localStorage

---

## 🔧 Technical Info

### Server
- Python HTTP Server
- Port: 8000
- Command: `python3 -m http.server 8000`

### File Structure
```
Live-shopping-flash-sale/
├── index.html                 # Halaman utama
├── login.html                 # Halaman login
├── register.html              # Halaman registrasi
├── script.js                  # Main app logic
├── auth.js                    # Authentication system
├── styles.css                 # All styling
└── live-shopping-flash-sale-data.json  # 100 products
```

### Browser Compatibility
- Chrome ✅
- Firefox ✅
- Safari ✅
- Edge ✅

---

## 🐛 Known Issues

### CORS Warnings
Beberapa gambar Unsplash mungkin mengalami CORS blocking di development environment. Ini **normal** dan tidak mempengaruhi fungsi aplikasi. Produk tetap ditampilkan dengan fallback placeholder.

### Session Expiry
- Tanpa "Remember me": 24 jam
- Dengan "Remember me": 30 hari

---

## 📞 Testing Flow

### Full User Journey
1. **Buka aplikasi** → http://localhost:8000
2. **Lihat produk** → Scroll dan filter kategori/status
3. **Klik produk** → Lihat detail di modal
4. **Coba add to cart** → Akan diminta login
5. **Klik "Masuk"** → Redirect ke login
6. **Login dengan demo** → demo@radiate.com / demo123
7. **Setelah login** → Navbar menampilkan nama user
8. **Add to cart lagi** → Berhasil!
9. **Klik user menu** → Lihat dropdown options
10. **Logout** → Kembali ke guest mode

---

## ✨ Next Features (Upcoming)

- [ ] Checkout & Payment
- [ ] Order History
- [ ] User Profile Management
- [ ] Wishlist/Favorites
- [ ] Live Chat
- [ ] Push Notifications
- [ ] Admin Dashboard

---

**Enjoy your Live Shopping experience! 🛍️**

Last updated: 2026-08-20
