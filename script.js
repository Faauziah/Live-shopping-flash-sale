// ==================== LIVE SHOPPING FLASH SALE APPLICATION ====================
// Radiate E-commerce - Dynamic Live Shopping Experience

// ==================== STATE MANAGEMENT ====================
let allProducts = [];
let filteredProducts = [];
let cart = [];
let currentCategory = 'All';
let currentStatus = 'all';
let selectedProduct = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', async () => {
    updateAuthUI();
    await loadProducts();
    initializeFilters();
    initializeModal();
    initializeCart();
    startLiveUpdates();
});

// ==================== UPDATE AUTH UI ====================
function updateAuthUI() {
    const userMenu = document.getElementById('userMenu');
    const loginBtn = document.getElementById('loginBtn');
    const userName = document.getElementById('userName');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownEmail = document.getElementById('dropdownEmail');
    
    if (isLoggedIn()) {
        const user = getCurrentUser();
        if (user) {
            // Show user menu
            userMenu.style.display = 'block';
            loginBtn.style.display = 'none';
            
            // Update user info
            const firstName = user.fullName.split(' ')[0];
            userName.textContent = firstName;
            dropdownName.textContent = user.fullName;
            dropdownEmail.textContent = user.email;
        }
    } else {
        // Show login button
        userMenu.style.display = 'none';
        loginBtn.style.display = 'flex';
    }
}

// ==================== LOAD PRODUCTS DATA ====================
async function loadProducts() {
    try {
        const response = await fetch('live-shopping-flash-sale-data.json');
        allProducts = await response.json();
        
        // Add default image if missing
        allProducts = allProducts.map(product => ({
            ...product,
            image_url: product.image_url || generatePlaceholderImage(product.category)
        }));
        
        filteredProducts = [...allProducts];
        renderProducts();
        updateViewersCount();
    } catch (error) {
        console.error('Error loading products:', error);
        showToast('Gagal memuat produk. Silakan refresh halaman.');
    }
}

// ==================== GENERATE PLACEHOLDER IMAGES ====================
function generatePlaceholderImage(category) {
    const imageMap = {
        'Beauty': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
        'Fashion': 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop',
        'Elektronik': 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=400&fit=crop',
        'RumahTangga': 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400&h=400&fit=crop',
        'Makanan': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop',
        'Olahraga': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=400&fit=crop',
        'IbuAnak': 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&h=400&fit=crop',
        'Aksesoris': 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&h=400&fit=crop'
    };
    return imageMap[category] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop';
}

// ==================== RENDER PRODUCTS ====================
function renderProducts() {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';
    
    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 48px;">
                <h3>Tidak ada produk ditemukan</h3>
                <p style="color: #666; margin-top: 8px;">Coba filter lain atau lihat semua produk</p>
            </div>
        `;
        return;
    }
    
    filteredProducts.forEach(product => {
        const card = createProductCard(product);
        productsGrid.appendChild(card);
    });
    
    startCountdowns();
}

// ==================== CREATE PRODUCT CARD ====================
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.onclick = () => openProductModal(product);
    
    const stockPercentage = (product.stock_sold / product.stock_total) * 100;
    const statusBadgeText = {
        'live': 'LIVE',
        'scheduled': 'AKAN DATANG',
        'ended': 'BERAKHIR'
    };
    
    card.innerHTML = `
        <div class="product-image-container">
            <img src="${product.image_url}" alt="${product.product_name}" class="product-image">
            <div class="status-badge ${product.status}">${statusBadgeText[product.status]}</div>
            <div class="discount-badge-card">-${product.discount_percent}%</div>
        </div>
        <div class="product-info">
            <div class="brand">${product.brand}</div>
            <h3 class="product-name">${product.product_name}</h3>
            <div class="price-container">
                <div class="flash-price">${formatCurrency(product.flash_price)}</div>
                <div class="original-price">${formatCurrency(product.original_price)}</div>
            </div>
            <div class="stock-progress">
                <div class="stock-bar-bg">
                    <div class="stock-bar-fill" style="width: ${stockPercentage}%"></div>
                </div>
                <div class="stock-text">
                    ${product.stock_sold} Terjual | ${product.stock_remaining} Tersisa
                </div>
            </div>
            ${product.status === 'live' ? `
                <div class="countdown-timer" data-end-time="${product.end_time}">
                    ⏰ <span class="time-remaining">Memuat...</span>
                </div>
            ` : ''}
        </div>
    `;
    
    return card;
}

// ==================== INITIALIZE FILTERS ====================
function initializeFilters() {
    // Category filters
    const filterPills = document.querySelectorAll('.filter-pill');
    filterPills.forEach(pill => {
        pill.addEventListener('click', () => {
            filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentCategory = pill.dataset.category;
            applyFilters();
        });
    });
    
    // Status filters
    const statusButtons = document.querySelectorAll('.status-btn');
    statusButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            statusButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentStatus = btn.dataset.status;
            applyFilters();
        });
    });
}

// ==================== APPLY FILTERS ====================
function applyFilters() {
    filteredProducts = allProducts.filter(product => {
        const categoryMatch = currentCategory === 'All' || product.category === currentCategory;
        const statusMatch = currentStatus === 'all' || product.status === currentStatus;
        return categoryMatch && statusMatch;
    });
    
    renderProducts();
}

// ==================== COUNTDOWN TIMER ====================
function startCountdowns() {
    const countdownTimers = document.querySelectorAll('.countdown-timer');
    
    setInterval(() => {
        countdownTimers.forEach(timer => {
            const endTime = new Date(timer.dataset.endTime);
            const now = new Date();
            const diff = endTime - now;
            
            if (diff > 0) {
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                
                const timeSpan = timer.querySelector('.time-remaining');
                if (timeSpan) {
                    timeSpan.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                }
            } else {
                timer.innerHTML = '⏰ <span class="time-remaining">Selesai</span>';
            }
        });
    }, 1000);
}

// ==================== MODAL FUNCTIONALITY ====================
function initializeModal() {
    const modal = document.getElementById('productModal');
    const modalClose = document.getElementById('modalClose');
    const modalOverlay = document.getElementById('modalOverlay');
    const addToCartBtn = document.getElementById('addToCartBtn');
    const qtyMinus = document.getElementById('qtyMinus');
    const qtyPlus = document.getElementById('qtyPlus');
    const qtyInput = document.getElementById('qtyInput');
    
    modalClose.onclick = closeModal;
    modalOverlay.onclick = closeModal;
    
    addToCartBtn.onclick = () => {
        if (selectedProduct) {
            const quantity = parseInt(qtyInput.value);
            addToCart(selectedProduct, quantity);
            closeModal();
        }
    };
    
    qtyMinus.onclick = () => {
        const current = parseInt(qtyInput.value);
        if (current > 1) qtyInput.value = current - 1;
    };
    
    qtyPlus.onclick = () => {
        const current = parseInt(qtyInput.value);
        const max = selectedProduct ? selectedProduct.stock_remaining : 10;
        if (current < max) qtyInput.value = current + 1;
    };
}

// ==================== OPEN PRODUCT MODAL ====================
function openProductModal(product) {
    selectedProduct = product;
    const modal = document.getElementById('productModal');
    
    // Update modal content
    document.getElementById('modalImage').src = product.image_url;
    document.getElementById('modalBrand').textContent = product.brand;
    document.getElementById('modalProductName').textContent = product.product_name;
    document.getElementById('modalFlashPrice').textContent = formatCurrency(product.flash_price);
    document.getElementById('modalOriginalPrice').textContent = formatCurrency(product.original_price);
    document.getElementById('modalDiscount').textContent = `-${product.discount_percent}%`;
    document.getElementById('modalStockSold').textContent = product.stock_sold;
    document.getElementById('modalStockRemaining').textContent = product.stock_remaining;
    document.getElementById('modalViewers').textContent = product.viewers_count;
    
    const stockPercentage = (product.stock_sold / product.stock_total) * 100;
    document.getElementById('modalStockFill').style.width = `${stockPercentage}%`;
    
    // Show size selector for fashion items
    const sizeSelector = document.getElementById('modalSizeSelector');
    if (product.category === 'Fashion') {
        sizeSelector.style.display = 'block';
    } else {
        sizeSelector.style.display = 'none';
    }
    
    // Reset quantity
    document.getElementById('qtyInput').value = 1;
    document.getElementById('qtyInput').max = product.stock_remaining;
    
    // Start modal countdown
    if (product.status === 'live') {
        startModalCountdown(product.end_time);
    } else {
        document.getElementById('modalTimer').style.display = 'none';
    }
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// ==================== CLOSE MODAL ====================
function closeModal() {
    const modal = document.getElementById('productModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
    selectedProduct = null;
}

// ==================== MODAL COUNTDOWN ====================
function startModalCountdown(endTime) {
    const timer = document.getElementById('modalTimer');
    timer.style.display = 'block';
    
    const interval = setInterval(() => {
        const end = new Date(endTime);
        const now = new Date();
        const diff = end - now;
        
        if (diff > 0) {
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            
            document.getElementById('modalHours').textContent = String(hours).padStart(2, '0');
            document.getElementById('modalMinutes').textContent = String(minutes).padStart(2, '0');
            document.getElementById('modalSeconds').textContent = String(seconds).padStart(2, '0');
        } else {
            clearInterval(interval);
            timer.innerHTML = '<div style="text-align: center; color: #666;">Flash sale telah berakhir</div>';
        }
    }, 1000);
}

// ==================== CART MANAGEMENT ====================
function initializeCart() {
    const cartBtn = document.getElementById('cartBtn');
    cartBtn.onclick = () => {
        if (!isLoggedIn()) {
            showToast('Silakan login terlebih dahulu', 'warning');
            setTimeout(() => {
                window.location.href = 'login.html?redirect=cart.html';
            }, 1500);
            return;
        }
        window.location.href = 'cart.html';
    };
    
    // Update cart badge on load
    updateCartBadge();
}

function addToCart(product, quantity) {
    // Check if user is logged in
    if (!isLoggedIn()) {
        showToast('Silakan login terlebih dahulu untuk menambahkan produk ke keranjang', 'warning');
        setTimeout(() => {
            window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
        }, 2000);
        return;
    }
    
    // Use order.js system
    const result = addToCartSystem(product, quantity);
    
    if (result.success) {
        updateCartBadge();
        showToast(result.message);
    } else {
        showToast(result.message, 'error');
    }
}

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
        const count = getCartCount();
        badge.textContent = count;
    }
}

// ==================== TOAST NOTIFICATION ====================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    
    // Set toast color based on type
    if (type === 'error') {
        toast.style.background = 'var(--color-danger)';
    } else if (type === 'warning') {
        toast.style.background = 'var(--color-accent-yellow)';
        toast.style.color = 'var(--color-primary)';
    } else {
        toast.style.background = 'var(--color-success)';
        toast.style.color = 'var(--color-secondary)';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==================== UPDATE VIEWERS COUNT ====================
function updateViewersCount() {
    const totalViewers = allProducts
        .filter(p => p.status === 'live')
        .reduce((sum, p) => sum + p.viewers_count, 0);
    
    document.getElementById('totalViewers').textContent = formatNumber(totalViewers);
}

// ==================== LIVE UPDATES ====================
function startLiveUpdates() {
    // Simulate live data updates every 5 seconds
    setInterval(() => {
        allProducts.forEach(product => {
            if (product.status === 'live' && product.stock_remaining > 0) {
                // Simulate random sales
                if (Math.random() > 0.7) {
                    const soldAmount = Math.floor(Math.random() * 3) + 1;
                    if (product.stock_remaining >= soldAmount) {
                        product.stock_sold += soldAmount;
                        product.stock_remaining -= soldAmount;
                    }
                }
                
                // Simulate viewer changes
                const viewerChange = Math.floor(Math.random() * 20) - 10;
                product.viewers_count = Math.max(0, product.viewers_count + viewerChange);
            }
        });
        
        renderProducts();
        updateViewersCount();
    }, 5000);
}

// ==================== UTILITY FUNCTIONS ====================
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

function formatNumber(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// ==================== SIZE SELECTOR ====================
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('size-btn')) {
        document.querySelectorAll('.size-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.target.classList.add('active');
    }
});

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});

console.log('🔥 Radiate Live Shopping Flash Sale - Initialized!');
