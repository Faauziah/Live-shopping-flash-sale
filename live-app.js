// ===== LIVE SHOPPING APPLICATION =====
const LIVE_CHAT_KEY = 'radiate_live_chat';
const LIVE_PRODUCTS_KEY = 'radiate_live_products';

let liveProducts = [];
let currentFeaturedIndex = 0;
let likeCount = 1234;
let viewerCount = 80843;
let isFollowing = false;

// ===== INITIALIZE =====
async function initLive() {
    // Load products
    await loadLiveProducts();
    
    // Load chat history
    loadChatHistory();
    
    // Start auto-features
    startViewerCountAnimation();
    startFeaturedProductRotation();
    startBotMessages();
    
    // Update cart badge
    if (typeof getCartCount === 'function') {
        const count = getCartCount();
        document.getElementById('cartBadgeLive').textContent = count;
    }
    
    // Auto scroll chat to bottom
    scrollChatToBottom();
}

// ===== LOAD PRODUCTS =====
async function loadLiveProducts() {
    try {
        const response = await fetch('live-shopping-flash-sale-data.json');
        const data = await response.json();
        
        // Filter only live products
        liveProducts = data.filter(p => p.status === 'live').slice(0, 10);
        
        // Display products
        displayLiveProducts();
        
        // Show first featured product
        showFeaturedProduct(0);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayLiveProducts() {
    const grid = document.getElementById('productGridLive');
    
    grid.innerHTML = liveProducts.map(product => `
        <div class="product-card-live" onclick="showFeaturedProductById('${product.product_id}')">
            <img src="${product.image_url}" alt="${product.product_name}">
            <div class="product-card-info">
                <div class="product-card-name">${product.product_name}</div>
                <div class="product-card-price">${formatCurrency(product.flash_price)}</div>
            </div>
        </div>
    `).join('');
    
    document.getElementById('productCount').textContent = `${liveProducts.length} produk`;
}

// ===== FEATURED PRODUCT =====
function showFeaturedProduct(index) {
    if (liveProducts.length === 0) return;
    
    currentFeaturedIndex = index % liveProducts.length;
    const product = liveProducts[currentFeaturedIndex];
    
    const featured = document.getElementById('featuredProduct');
    document.getElementById('featuredImg').src = product.image_url;
    document.getElementById('featuredName').textContent = product.product_name;
    document.getElementById('featuredPrice').textContent = formatCurrency(product.flash_price);
    
    const discount = Math.round(((product.original_price - product.flash_price) / product.original_price) * 100);
    document.getElementById('featuredDiscount').textContent = `-${discount}%`;
    
    // Show with animation
    featured.classList.add('show');
    
    // Send system message
    addSystemMessage(`🎯 Host menampilkan: ${product.product_name}`);
    
    // Hide after 10 seconds
    setTimeout(() => {
        featured.classList.remove('show');
    }, 10000);
}

function showFeaturedProductById(productId) {
    const index = liveProducts.findIndex(p => p.product_id === productId);
    if (index !== -1) {
        showFeaturedProduct(index);
    }
}

function startFeaturedProductRotation() {
    setInterval(() => {
        currentFeaturedIndex++;
        showFeaturedProduct(currentFeaturedIndex);
    }, 15000); // Every 15 seconds
}

// ===== QUICK BUY =====
function quickBuyFeatured() {
    const product = liveProducts[currentFeaturedIndex];
    
    if (!product) return;
    
    // Check if logged in
    if (typeof isLoggedIn === 'function' && !isLoggedIn()) {
        alert('Silakan login terlebih dahulu!');
        window.location.href = 'login.html?redirect=live.html';
        return;
    }
    
    // Add to cart
    if (typeof addToCartSystem === 'function') {
        const result = addToCartSystem(product, 1);
        if (result.success) {
            showToast('✅ Produk ditambahkan ke keranjang!');
            
            // Update cart badge
            const count = getCartCount();
            document.getElementById('cartBadgeLive').textContent = count;
            
            // Send chat message
            const user = getCurrentUser();
            if (user) {
                addChatMessage(user.fullName.split(' ')[0], `Beli ${product.product_name}! 🛒`, false);
            }
        }
    }
}

// ===== CHAT FUNCTIONS =====
function loadChatHistory() {
    const history = JSON.parse(localStorage.getItem(LIVE_CHAT_KEY) || '[]');
    
    // Keep only last 50 messages
    const recentMessages = history.slice(-50);
    
    const messagesContainer = document.getElementById('chatMessages');
    messagesContainer.innerHTML = '';
    
    // Add welcome message
    addSystemMessage('💬 Selamat datang di Live Shopping Radiate!');
    addSystemMessage('🔥 Flash Sale spesial sedang berlangsung!');
    
    // Add recent messages
    recentMessages.forEach(msg => {
        appendChatMessage(msg);
    });
    
    scrollChatToBottom();
}

function sendMessage(event) {
    event.preventDefault();
    
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Get user info
    let userName = 'Guest';
    if (typeof isLoggedIn === 'function' && isLoggedIn()) {
        const user = getCurrentUser();
        userName = user ? user.fullName.split(' ')[0] : 'User';
    }
    
    // Add message
    addChatMessage(userName, message, false);
    
    // Clear input
    input.value = '';
    
    // Sometimes host responds
    if (Math.random() < 0.3) {
        setTimeout(() => {
            const responses = [
                'Terima kasih sudah bertanya! 😊',
                'Stok masih ready! Buruan checkout! 🔥',
                'Harga spesial hanya untuk hari ini! 💰',
                'Mantap! Langsung order ya! ⚡'
            ];
            const response = responses[Math.floor(Math.random() * responses.length)];
            addChatMessage('Radiate Official', response, true);
        }, 1000 + Math.random() * 2000);
    }
}

function sendQuickMessage(text) {
    // Get user info
    let userName = 'Guest';
    if (typeof isLoggedIn === 'function' && isLoggedIn()) {
        const user = getCurrentUser();
        userName = user ? user.fullName.split(' ')[0] : 'User';
    }
    
    addChatMessage(userName, text, false);
}

function addChatMessage(author, text, isHost = false) {
    const message = {
        author,
        text,
        isHost,
        timestamp: new Date().toISOString()
    };
    
    // Save to history
    const history = JSON.parse(localStorage.getItem(LIVE_CHAT_KEY) || '[]');
    history.push(message);
    
    // Keep only last 100 messages
    if (history.length > 100) {
        history.shift();
    }
    
    localStorage.setItem(LIVE_CHAT_KEY, JSON.stringify(history));
    
    // Display
    appendChatMessage(message);
    scrollChatToBottom();
}

function appendChatMessage(message) {
    const messagesContainer = document.getElementById('chatMessages');
    
    const messageEl = document.createElement('div');
    messageEl.className = 'chat-message';
    
    const avatarUrl = message.isHost 
        ? 'https://ui-avatars.com/api/?name=Radiate+Store&background=FF8C42&color=fff&size=32'
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(message.author)}&background=667eea&color=fff&size=32`;
    
    const time = new Date(message.timestamp);
    const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
    
    messageEl.innerHTML = `
        <img src="${avatarUrl}" alt="${message.author}" class="message-avatar">
        <div class="message-content">
            <div class="message-author ${message.isHost ? 'host' : ''}">${message.author}</div>
            <div class="message-text">${escapeHtml(message.text)}</div>
            <div class="message-time">${timeStr}</div>
        </div>
    `;
    
    messagesContainer.appendChild(messageEl);
}

function addSystemMessage(text) {
    const messagesContainer = document.getElementById('chatMessages');
    
    const messageEl = document.createElement('div');
    messageEl.className = 'system-message';
    messageEl.textContent = text;
    
    messagesContainer.appendChild(messageEl);
    scrollChatToBottom();
}

function scrollChatToBottom() {
    const messagesContainer = document.getElementById('chatMessages');
    setTimeout(() => {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 100);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== BOT MESSAGES =====
function startBotMessages() {
    const botMessages = [
        { author: 'Budi', text: 'Harganya berapa kak?' },
        { author: 'Siti', text: 'Wah bagus banget! 😍' },
        { author: 'Andi', text: 'Ready stok ga kak?' },
        { author: 'Rina', text: 'Bisa COD?' },
        { author: 'Dedi', text: 'Mantap! Langsung order 🔥' },
        { author: 'Mega', text: 'Ada garansi ga?' },
        { author: 'Tono', text: 'Kirim ke Surabaya bisa?' },
        { author: 'Lisa', text: 'Warna lain ada ga?' },
        { author: 'Agus', text: 'Ukuran berapa aja?' },
        { author: 'Fitri', text: 'Kualitas bagus ga kak?' }
    ];
    
    function sendBotMessage() {
        const msg = botMessages[Math.floor(Math.random() * botMessages.length)];
        addChatMessage(msg.author, msg.text, false);
        
        // Random interval 5-15 seconds
        const delay = 5000 + Math.random() * 10000;
        setTimeout(sendBotMessage, delay);
    }
    
    // Start after 3 seconds
    setTimeout(sendBotMessage, 3000);
}

// ===== INTERACTIONS =====
function sendLike() {
    likeCount++;
    document.getElementById('likeCount').textContent = formatCount(likeCount);
    
    // Create like animation
    createLikeAnimation();
    
    // Haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
}

function createLikeAnimation() {
    const container = document.getElementById('likeContainer');
    const like = document.createElement('div');
    like.className = 'like-item';
    like.textContent = '❤️';
    like.style.left = Math.random() * 80 + 10 + '%';
    like.style.bottom = '100px';
    
    container.appendChild(like);
    
    setTimeout(() => {
        like.remove();
    }, 3000);
}

function sendGift() {
    const gifts = ['🎁', '💎', '🌟', '🎉', '👑', '🔥', '⭐'];
    const gift = gifts[Math.floor(Math.random() * gifts.length)];
    
    // Check if logged in
    if (typeof isLoggedIn === 'function' && !isLoggedIn()) {
        alert('Silakan login untuk mengirim gift!');
        return;
    }
    
    // Create gift animation
    createGiftAnimation(gift);
    
    // Send chat message
    const user = getCurrentUser();
    if (user) {
        addChatMessage(user.fullName.split(' ')[0], `Mengirim ${gift} ke host!`, false);
    }
    
    showToast(`Terima kasih sudah mengirim ${gift}!`);
}

function createGiftAnimation(emoji) {
    const container = document.getElementById('giftContainer');
    
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            const giftEl = document.createElement('div');
            giftEl.className = 'gift-item';
            giftEl.textContent = emoji;
            giftEl.style.left = Math.random() * 80 + 10 + '%';
            giftEl.style.bottom = '0';
            
            container.appendChild(giftEl);
            
            setTimeout(() => {
                giftEl.remove();
            }, 3000);
        }, i * 100);
    }
}

function shareStream() {
    if (navigator.share) {
        navigator.share({
            title: 'Live Shopping Radiate',
            text: 'Ayo nonton live shopping flash sale di Radiate!',
            url: window.location.href
        }).catch(err => console.log('Share canceled'));
    } else {
        // Copy link
        navigator.clipboard.writeText(window.location.href);
        showToast('✅ Link live shopping disalin!');
    }
}

function toggleFollow() {
    isFollowing = !isFollowing;
    const btn = document.querySelector('.follow-btn');
    const text = document.getElementById('followText');
    
    if (isFollowing) {
        btn.classList.add('following');
        text.textContent = '✓ Following';
        showToast('✅ Berhasil follow!');
    } else {
        btn.classList.remove('following');
        text.textContent = '+ Follow';
    }
}

// ===== VIEWER COUNT ANIMATION =====
function startViewerCountAnimation() {
    setInterval(() => {
        // Random increase/decrease
        const change = Math.floor(Math.random() * 200) - 50;
        viewerCount = Math.max(50000, viewerCount + change);
        
        document.getElementById('viewerNumber').textContent = formatCount(viewerCount);
    }, 5000);
}

// ===== UTILITY FUNCTIONS =====
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

function formatCount(count) {
    if (count >= 1000000) {
        return (count / 1000000).toFixed(1) + 'M';
    } else if (count >= 1000) {
        return (count / 1000).toFixed(1) + 'K';
    }
    return count.toString();
}

function showToast(message) {
    // Create toast if it doesn't exist
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        toast.id = 'toast';
        toast.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/>
            </svg>
            <span id="toastMessage"></span>
        `;
        document.body.appendChild(toast);
    }
    
    const toastMessage = document.getElementById('toastMessage');
    toastMessage.textContent = message;
    toast.style.background = 'var(--color-success)';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== INITIALIZE ON LOAD =====
initLive();
