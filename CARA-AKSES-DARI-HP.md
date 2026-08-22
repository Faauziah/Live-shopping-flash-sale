# 📱 Cara Akses Aplikasi dari HP Teman

## 🌐 Metode 1: GitHub Codespace Port Forwarding (Paling Mudah)

GitHub Codespace secara otomatis membuat port forwarding untuk aplikasi Anda. Ikuti langkah berikut:

### Langkah-langkah:

1. **Buka Tab "PORTS" di VS Code**
   - Di bagian bawah VS Code, klik tab **"PORTS"** (sebelah Terminal)
   - Atau tekan `Ctrl + Shift + P` dan ketik "View: Toggle Ports"

2. **Cari Port 8000**
   - Anda akan melihat daftar ports yang sedang digunakan
   - Cari port **8000** (Python HTTP Server)

3. **Ubah Port Visibility menjadi PUBLIC**
   - Klik kanan pada port 8000
   - Pilih **"Port Visibility" → "Public"**
   - Atau klik icon globe/lock untuk mengubah visibility

4. **Salin URL Public**
   - Setelah port menjadi public, akan ada URL seperti:
     ```
     https://RANDOM-8000.app.github.dev
     ```
   - Klik kanan pada port → **"Copy Local Address"**
   - Atau hover dan klik icon copy

5. **Share URL ke Teman**
   - Kirim URL tersebut ke teman via WhatsApp/Telegram/etc
   - Teman bisa langsung buka di browser HP mereka
   - Tidak perlu install apa-apa, langsung akses via browser!

### Contoh URL yang di-share:
```
https://scaling-computing-machine-5wrx6pwq7w5h9x9r-8000.app.github.dev
```

---

## 🚀 Metode 2: Menggunakan Ngrok (Alternatif)

Jika Codespace port forwarding tidak bekerja, gunakan Ngrok:

### Instalasi Ngrok:

```bash
# Download ngrok
curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null
echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list
sudo apt update && sudo apt install ngrok

# Atau download langsung
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz
tar -xvzf ngrok-v3-stable-linux-amd64.tgz
sudo mv ngrok /usr/local/bin/
```

### Cara Pakai Ngrok:

1. **Daftar akun gratis di ngrok.com**
   - Buka https://ngrok.com/
   - Sign up gratis
   - Dapatkan Auth Token

2. **Setup Auth Token**
   ```bash
   ngrok config add-authtoken YOUR_TOKEN_HERE
   ```

3. **Jalankan Ngrok**
   ```bash
   ngrok http 8000
   ```

4. **Salin URL yang Muncul**
   - Ngrok akan menampilkan URL seperti:
     ```
     Forwarding: https://abc123.ngrok.io -> http://localhost:8000
     ```
   - Salin URL `https://abc123.ngrok.io`
   - Share ke teman!

---

## 🌍 Metode 3: Localtunnel (Paling Simple)

Alternatif lain yang sangat mudah:

### Instalasi:
```bash
npm install -g localtunnel
```

### Cara Pakai:
```bash
lt --port 8000
```

Output:
```
your url is: https://random-subdomain.loca.lt
```

Share URL tersebut ke teman!

---

## 📝 Catatan Penting:

### ✅ Yang Bisa Dilakukan Teman:
- Buka aplikasi di browser HP
- Register/Login
- Belanja produk
- Checkout dan order
- Lihat profil
- Upgrade ke akun bisnis
- **TIDAK BISA**: Akses kamera untuk live streaming (kecuali buka di HP mereka sendiri)

### ⚠️ Batasan:
- **Kamera live streaming**: Hanya bisa digunakan di device yang buka aplikasi (karena kamera adalah hardware local)
- **Data localStorage**: Setiap device punya data sendiri (tidak shared)
- **Ngrok free**: Session timeout setelah 2 jam (harus restart)
- **Localtunnel**: Kadang butuh verifikasi captcha di first visit

### 🔒 Security:
- Gunakan HTTPS (semua metode di atas sudah HTTPS)
- Jangan share URL ke public/social media
- Hanya share ke orang yang dipercaya
- URL akan expired jika server di-stop

---

## 🎯 Recommended: Metode 1 (Codespace)

Paling mudah dan reliable adalah menggunakan GitHub Codespace port forwarding karena:
- ✅ Sudah built-in, tidak perlu install apa-apa
- ✅ HTTPS otomatis
- ✅ Stabil selama Codespace aktif
- ✅ Tidak ada timeout
- ✅ Tidak perlu auth token

---

## 🆘 Troubleshooting:

### Problem: Teman tidak bisa akses URL
**Solusi:**
1. Pastikan port 8000 visibility = **Public** (bukan Private)
2. Pastikan Python server masih running
3. Coba restart server:
   ```bash
   # Kill server lama
   pkill -f "python3 -m http.server 8000"
   
   # Start server baru
   cd /workspaces/Live-shopping-flash-sale
   python3 -m http.server 8000
   ```

### Problem: URL berubah setiap restart
**Solusi:**
- GitHub Codespace URL akan sama selama Codespace yang sama
- Ngrok free akan generate random subdomain setiap start
- Localtunnel bisa request custom subdomain: `lt --port 8000 --subdomain mycustomname`

### Problem: Live streaming tidak jalan di HP teman
**Solusi:**
- **Normal!** Live streaming butuh kamera di HP teman sendiri
- Teman harus buka `live-seller.html` di HP mereka sendiri
- Atau use case: Teman sebagai **penonton** buka `live.html` untuk nonton live Anda

---

## 📞 Support:

Jika ada masalah, cek:
1. Server status: `ps aux | grep python3`
2. Port status di VS Code tab "PORTS"
3. Firewall/network settings

**Selamat berbagi aplikasi dengan teman! 🎉**
