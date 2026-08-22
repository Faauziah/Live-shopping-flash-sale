#!/bin/bash

# ==================== RADIATE LIVE SHOPPING SERVER ====================
# Script untuk menjalankan aplikasi Live Shopping Flash Sale
# ======================================================================

# Warna untuk output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Banner
echo -e "${BLUE}"
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                                                           ║"
echo "║           🌟 RADIATE LIVE SHOPPING FLASH SALE 🌟          ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Cek apakah Python3 terinstall
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Error: Python3 tidak ditemukan!${NC}"
    echo -e "${YELLOW}📥 Silakan install Python3 terlebih dahulu.${NC}"
    exit 1
fi

# Dapatkan direktori script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Cek apakah file penting ada
if [ ! -f "index.html" ]; then
    echo -e "${RED}❌ Error: File index.html tidak ditemukan!${NC}"
    exit 1
fi

if [ ! -f "live-shopping-flash-sale-data.json" ]; then
    echo -e "${YELLOW}⚠️  Warning: File data JSON tidak ditemukan!${NC}"
fi

# Port default
PORT=8000

# Cek apakah port sudah digunakan
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo -e "${YELLOW}⚠️  Port $PORT sudah digunakan!${NC}"
    echo -e "${BLUE}🔄 Mencoba port alternatif...${NC}"
    PORT=8001
    
    # Cek port 8001
    if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1 ; then
        PORT=8002
    fi
fi

# Tampilkan informasi
echo -e "${GREEN}✅ Server siap dijalankan!${NC}"
echo ""
echo -e "${BLUE}📂 Direktori:${NC} $SCRIPT_DIR"
echo -e "${BLUE}🌐 Port:${NC} $PORT"
echo ""
echo -e "${GREEN}🚀 Memulai server...${NC}"
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✨ APLIKASI BERJALAN!${NC}"
echo ""
echo -e "${BLUE}📱 Buka di browser:${NC}"
echo -e "   ${GREEN}▶ http://localhost:$PORT${NC}"
echo -e "   ${GREEN}▶ http://127.0.0.1:$PORT${NC}"
echo ""
echo -e "${YELLOW}⚡ Halaman yang tersedia:${NC}"
echo -e "   • ${BLUE}http://localhost:$PORT${NC} - Halaman Utama"
echo -e "   • ${BLUE}http://localhost:$PORT/live.html${NC} - Live Shopping"
echo -e "   • ${BLUE}http://localhost:$PORT/login.html${NC} - Login"
echo -e "   • ${BLUE}http://localhost:$PORT/register.html${NC} - Register"
echo -e "   • ${BLUE}http://localhost:$PORT/orders.html${NC} - Pesanan"
echo -e "   • ${BLUE}http://localhost:$PORT/profile.html${NC} - Profil"
echo ""
echo -e "${RED}❌ Tekan CTRL+C untuk menghentikan server${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Jalankan server
python3 -m http.server $PORT

# Pesan saat server dihentikan
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${RED}🛑 Server dihentikan!${NC}"
echo -e "${GREEN}✅ Terima kasih telah menggunakan Radiate Live Shopping!${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
