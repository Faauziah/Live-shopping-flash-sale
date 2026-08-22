// ===== BUSINESS DASHBOARD APPLICATION =====

// Check if user is business account
function checkBusinessAccount() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html?redirect=business.html';
        return false;
    }

    if (!isBusinessAccount()) {
        alert('Akses ditolak! Hanya akun bisnis yang bisa mengakses halaman ini.');
        window.location.href = 'profile.html';
        return false;
    }

    return true;
}

// Initialize dashboard
function initDashboard() {
    if (!checkBusinessAccount()) return;

    loadStoreInfo();
    loadStats();
    loadMyProducts();
    loadFollowers();
    loadRecentOrders();
    loadActivities();
    updateLiveStatus();
}

// Load store information
function loadStoreInfo() {
    const user = getCurrentUser();
    if (!user) return;

    document.getElementById('storeName').textContent = user.storeName || 'Nama Toko';
    document.getElementById('userName').textContent = user.fullName.split(' ')[0];
}

// Load statistics
function loadStats() {
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const user = users.find(u => u.id === currentUser.id);
    if (!user || !user.businessInfo) return;

    // Get all orders
    const allOrders = JSON.parse(localStorage.getItem('radiate_orders') || '[]');
    const userOrders = allOrders.filter(order => order.userId === user.id);

    // Calculate total sales
    const totalSales = userOrders.reduce((sum, order) => {
        if (order.status !== 'cancelled') {
            return sum + order.totalAmount;
        }
        return sum;
    }, 0);

    // Update stats
    document.getElementById('totalSales').textContent = formatCurrency(totalSales);
    document.getElementById('totalOrders').textContent = userOrders.length;
    document.getElementById('totalProducts').textContent = user.businessInfo.totalProducts || 0;
    document.getElementById('totalFollowers').textContent = user.businessInfo.followers || 0;

    // Update business info
    user.businessInfo.totalSales = totalSales;
    localStorage.setItem('radiate_users', JSON.stringify(users));
}

// Load recent orders
function loadRecentOrders() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const allOrders = JSON.parse(localStorage.getItem('radiate_orders') || '[]');
    const userOrders = allOrders
        .filter(order => order.userId === currentUser.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    const tableBody = document.getElementById('ordersTableBody');

    if (userOrders.length === 0) {
        tableBody.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M9 2L7.17 4H2v2h20V4h-5.17L15 2H9zm0 2l.83 1h4.34L15 4H9zM3 7v12a2 2 0 002 2h14a2 2 0 002-2V7H3z"/>
                </svg>
                <p>Belum ada pesanan</p>
            </div>
        `;
        return;
    }

    tableBody.innerHTML = userOrders.map(order => `
        <div class="table-row">
            <div><strong>#${order.orderId.substring(0, 8)}</strong></div>
            <div>${order.shippingInfo.fullName}</div>
            <div><strong>${formatCurrency(order.totalAmount)}</strong></div>
            <div><span class="order-status ${order.status}">${getStatusText(order.status)}</span></div>
            <div><button class="btn-view" onclick="viewOrder('${order.orderId}')">Lihat</button></div>
        </div>
    `).join('');
}

// Update live status
function updateLiveStatus() {
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const user = users.find(u => u.id === currentUser.id);
    if (!user || !user.businessInfo) return;

    const isLive = user.businessInfo.isLive || false;
    const statusBadge = document.getElementById('liveStatus');
    const btnGoLive = document.getElementById('btnGoLive');
    const btnStopLive = document.getElementById('btnStopLive');

    if (isLive) {
        statusBadge.textContent = '🔴 Live';
        statusBadge.className = 'status-badge live';
        btnGoLive.style.display = 'none';
        btnStopLive.style.display = 'inline-flex';
    } else {
        statusBadge.textContent = 'Offline';
        statusBadge.className = 'status-badge offline';
        btnGoLive.style.display = 'inline-flex';
        btnStopLive.style.display = 'none';
    }
}

// Go live function
function goLive() {
    if (confirm('Mulai live streaming sekarang?')) {
        const result = startLiveStreaming();
        
        if (result.success) {
            // Redirect to live seller control panel
            window.location.href = 'live-seller.html';
        } else {
            alert(result.message);
        }
    }
}

// Stop live function
function stopLive() {
    if (confirm('Akhiri live streaming?')) {
        const result = stopLiveStreaming();
        
        if (result.success) {
            updateLiveStatus();
            alert('Live streaming telah berakhir');
        } else {
            alert(result.message);
        }
    }
}

// View order details
function viewOrder(orderId) {
    window.location.href = `orders.html?orderId=${orderId}`;
}

// Get status text
function getStatusText(status) {
    const statusMap = {
        'pending': 'Menunggu',
        'processing': 'Diproses',
        'shipped': 'Dikirim',
        'delivered': 'Selesai',
        'cancelled': 'Dibatalkan'
    };
    return statusMap[status] || status;
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// ===== NEW FUNCTIONS =====

// Load my products
async function loadMyProducts() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    try {
        // Get products from localStorage first (user's own products)
        let myProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
        
        // Filter by seller ID
        myProducts = myProducts.filter(p => p.seller_id === currentUser.id);
        
        // If no products in localStorage, load from JSON as demo
        if (myProducts.length === 0) {
            const response = await fetch('live-shopping-flash-sale-data.json');
            const allProducts = await response.json();
            
            // Use first 6 products as demo (assign to current seller)
            myProducts = allProducts.slice(0, 6).map(p => ({
                ...p,
                seller_id: currentUser.id,
                seller_name: currentUser.storeName || currentUser.fullName
            }));
            
            // Save demo products to localStorage
            const existingProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
            const mergedProducts = [...existingProducts, ...myProducts];
            localStorage.setItem('radiate_seller_products', JSON.stringify(mergedProducts));
        }
        
        const grid = document.getElementById('myProductsGrid');
        
        if (myProducts.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"></path>
                    </svg>
                    <p>Belum ada produk</p>
                    <button class="btn-primary" onclick="openAddProductModal()">Tambah Produk Pertama</button>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = myProducts.map(product => `
            <div class="product-card">
                <div class="product-image">
                    <img src="${product.image_url}" alt="${product.product_name}" onerror="this.src='https://via.placeholder.com/400?text=No+Image'">
                    <div class="product-badge ${product.status}">${getProductStatusText(product.status)}</div>
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.product_name}</h3>
                    <p class="product-brand">${product.brand}</p>
                    <div class="product-price">
                        <span class="price-flash">${formatCurrency(product.flash_price)}</span>
                        <span class="price-original">${formatCurrency(product.original_price)}</span>
                        <span class="price-discount">-${product.discount_percent}%</span>
                    </div>
                    <div class="product-stats">
                        <span class="stat">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"></path>
                            </svg>
                            ${product.stock_remaining} stok
                        </span>
                        <span class="stat">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
                                <polyline points="22 4 12 14.01 9 11.01"></polyline>
                            </svg>
                            ${product.stock_sold || 0} terjual
                        </span>
                    </div>
                    <div class="product-actions">
                        <button class="btn-edit" onclick="editProduct('${product.product_id}')">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                            Edit
                        </button>
                        <button class="btn-delete" onclick="deleteProduct('${product.product_id}')">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
        
        // Update total products in businessInfo
        const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
        const userIndex = users.findIndex(u => u.id === currentUser.id);
        if (userIndex !== -1) {
            if (!users[userIndex].businessInfo) {
                users[userIndex].businessInfo = {};
            }
            users[userIndex].businessInfo.totalProducts = myProducts.length;
            localStorage.setItem('radiate_users', JSON.stringify(users));
            document.getElementById('totalProducts').textContent = myProducts.length;
        }
        
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('myProductsGrid').innerHTML = `
            <div class="empty-state">
                <p>❌ Gagal memuat produk</p>
                <button class="btn-primary" onclick="loadMyProducts()">Coba Lagi</button>
            </div>
        `;
    }
}

// Load followers
function loadFollowers() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    // Generate dummy followers for demo
    const dummyFollowers = [
        { id: 1, name: 'Siti Nurhaliza', avatar: '👩', joinedDate: '2026-08-15', isActive: true },
        { id: 2, name: 'Ahmad Rizki', avatar: '👨', joinedDate: '2026-08-16', isActive: true },
        { id: 3, name: 'Dewi Lestari', avatar: '👩', joinedDate: '2026-08-17', isActive: false },
        { id: 4, name: 'Budi Santoso', avatar: '👨', joinedDate: '2026-08-18', isActive: true },
        { id: 5, name: 'Rina Wijaya', avatar: '👩', joinedDate: '2026-08-19', isActive: true },
    ];
    
    const followersList = document.getElementById('followersList');
    
    if (dummyFollowers.length === 0) {
        followersList.innerHTML = `
            <div class="empty-state">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                </svg>
                <p>Belum ada followers</p>
            </div>
        `;
        return;
    }
    
    followersList.innerHTML = dummyFollowers.slice(0, 5).map(follower => `
        <div class="follower-item">
            <div class="follower-avatar">${follower.avatar}</div>
            <div class="follower-info">
                <div class="follower-name">${follower.name}</div>
                <div class="follower-meta">
                    ${follower.isActive ? '<span class="active-badge">🟢 Aktif</span>' : '<span class="inactive-badge">⚫ Tidak aktif</span>'}
                    <span class="follower-date">Mengikuti sejak ${formatDate(follower.joinedDate)}</span>
                </div>
            </div>
            <button class="btn-message" onclick="messageFollower(${follower.id})">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"></path>
                </svg>
            </button>
        </div>
    `).join('');
    
    // Update followers count
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) {
        if (!users[userIndex].businessInfo) {
            users[userIndex].businessInfo = {};
        }
        users[userIndex].businessInfo.followers = dummyFollowers.length;
        localStorage.setItem('radiate_users', JSON.stringify(users));
        document.getElementById('totalFollowers').textContent = dummyFollowers.length;
    }
}

// Load recent activities
function loadActivities() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    // Generate dummy activities
    const activities = [
        { icon: '🛒', text: 'Pesanan baru dari Ahmad Rizki', time: '5 menit yang lalu', type: 'order' },
        { icon: '👥', text: 'Dewi Lestari mulai mengikuti toko Anda', time: '15 menit yang lalu', type: 'follower' },
        { icon: '⭐', text: 'Review baru (5 bintang) dari Siti Nurhaliza', time: '1 jam yang lalu', type: 'review' },
        { icon: '📦', text: 'Produk "Kaos Oversize Pria" terjual 3 unit', time: '2 jam yang lalu', type: 'sale' },
        { icon: '🔔', text: 'Stok "Lipstik Matte" tersisa 5 unit', time: '3 jam yang lalu', type: 'stock' },
    ];
    
    const activitiesList = document.getElementById('activitiesList');
    
    activitiesList.innerHTML = activities.map(activity => `
        <div class="activity-item ${activity.type}">
            <div class="activity-icon">${activity.icon}</div>
            <div class="activity-content">
                <div class="activity-text">${activity.text}</div>
                <div class="activity-time">${activity.time}</div>
            </div>
        </div>
    `).join('');
}

// Get product status text
function getProductStatusText(status) {
    const statusMap = {
        'live': '🔴 Live',
        'scheduled': '⏰ Terjadwal',
        'ended': '✅ Selesai',
        'active': '✅ Aktif',
        'inactive': '⚪ Tidak Aktif'
    };
    return statusMap[status] || status;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

// Edit product
function editProduct(productId) {
    alert(`Edit produk: ${productId}\n\nFitur edit produk segera hadir!`);
}

// Delete product
function deleteProduct(productId) {
    if (confirm('Yakin ingin menghapus produk ini?')) {
        alert(`Produk ${productId} dihapus!\n\n(Demo mode - produk tidak benar-benar dihapus)`);
    }
}

// Show all followers
function showAllFollowers() {
    alert('Fitur lihat semua followers segera hadir!');
}

// Message follower
function messageFollower(followerId) {
    alert(`Kirim pesan ke follower ID: ${followerId}\n\nFitur chat segera hadir!`);
}

// ===== PRODUCT MANAGEMENT =====

// Open add product modal
function openAddProductModal() {
    document.getElementById('addProductModal').style.display = 'flex';
    
    // Auto-calculate flash price when discount changes
    const discountInput = document.getElementById('discountPercent');
    const originalPriceInput = document.getElementById('originalPrice');
    const flashPriceInput = document.getElementById('flashPrice');
    
    function calculateFlashPrice() {
        const originalPrice = parseFloat(originalPriceInput.value) || 0;
        const discount = parseFloat(discountInput.value) || 0;
        const flashPrice = originalPrice - (originalPrice * discount / 100);
        flashPriceInput.value = Math.round(flashPrice);
    }
    
    discountInput.addEventListener('input', calculateFlashPrice);
    originalPriceInput.addEventListener('input', calculateFlashPrice);
    
    // Toggle flash sale options
    const isFlashSaleCheckbox = document.getElementById('isFlashSale');
    const flashSaleOptions = document.getElementById('flashSaleOptions');
    
    isFlashSaleCheckbox.addEventListener('change', function() {
        flashSaleOptions.style.display = this.checked ? 'grid' : 'none';
    });
}

// Close add product modal
function closeAddProductModal() {
    document.getElementById('addProductModal').style.display = 'none';
    document.getElementById('addProductForm').reset();
}

// Submit add product
async function submitAddProduct(event) {
    event.preventDefault();
    
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    
    // Get form data
    const productData = {
        product_id: 'PRD' + Date.now(),
        product_name: document.getElementById('productName').value,
        brand: document.getElementById('productBrand').value,
        category: document.getElementById('productCategory').value,
        original_price: parseFloat(document.getElementById('originalPrice').value),
        discount_percent: parseFloat(document.getElementById('discountPercent').value),
        flash_price: parseFloat(document.getElementById('flashPrice').value),
        stock_total: parseInt(document.getElementById('stockTotal').value),
        stock_sold: 0,
        stock_remaining: parseInt(document.getElementById('stockTotal').value),
        image_url: document.getElementById('productImage').value,
        description: document.getElementById('productDescription').value || '',
        status: 'scheduled',
        seller_id: currentUser.id,
        seller_name: currentUser.storeName || currentUser.fullName,
        created_at: new Date().toISOString(),
        currency: 'IDR'
    };
    
    // Handle flash sale
    const isFlashSale = document.getElementById('isFlashSale').checked;
    if (isFlashSale) {
        productData.flash_sale_id = 'FS' + Date.now();
        productData.start_time = document.getElementById('flashStartTime').value || new Date().toISOString();
        productData.end_time = document.getElementById('flashEndTime').value || new Date(Date.now() + 24*60*60*1000).toISOString();
        productData.status = 'scheduled';
        productData.viewers_count = 0;
    }
    
    // Save to localStorage
    let myProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
    myProducts.push(productData);
    localStorage.setItem('radiate_seller_products', JSON.stringify(myProducts));
    
    // Show success message
    showNotification('✅ Produk berhasil ditambahkan!', 'success');
    
    // Close modal and reload products
    closeAddProductModal();
    await loadMyProducts();
    loadStats();
}

// Edit product
function editProduct(productId) {
    const myProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
    const product = myProducts.find(p => p.product_id === productId);
    
    if (!product) {
        alert('Produk tidak ditemukan!');
        return;
    }
    
    // Populate form
    document.getElementById('editProductId').value = product.product_id;
    document.getElementById('editProductName').value = product.product_name;
    document.getElementById('editProductBrand').value = product.brand;
    document.getElementById('editProductCategory').value = product.category;
    document.getElementById('editOriginalPrice').value = product.original_price;
    document.getElementById('editDiscountPercent').value = product.discount_percent;
    document.getElementById('editStockRemaining').value = product.stock_remaining;
    document.getElementById('editProductStatus').value = product.status;
    
    // Show modal
    document.getElementById('editProductModal').style.display = 'flex';
}

// Close edit product modal
function closeEditProductModal() {
    document.getElementById('editProductModal').style.display = 'none';
    document.getElementById('editProductForm').reset();
}

// Submit edit product
async function submitEditProduct(event) {
    event.preventDefault();
    
    const productId = document.getElementById('editProductId').value;
    let myProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
    const productIndex = myProducts.findIndex(p => p.product_id === productId);
    
    if (productIndex === -1) {
        alert('Produk tidak ditemukan!');
        return;
    }
    
    // Update product data
    const originalPrice = parseFloat(document.getElementById('editOriginalPrice').value);
    const discountPercent = parseFloat(document.getElementById('editDiscountPercent').value);
    const flashPrice = originalPrice - (originalPrice * discountPercent / 100);
    
    myProducts[productIndex].product_name = document.getElementById('editProductName').value;
    myProducts[productIndex].brand = document.getElementById('editProductBrand').value;
    myProducts[productIndex].category = document.getElementById('editProductCategory').value;
    myProducts[productIndex].original_price = originalPrice;
    myProducts[productIndex].discount_percent = discountPercent;
    myProducts[productIndex].flash_price = Math.round(flashPrice);
    myProducts[productIndex].stock_remaining = parseInt(document.getElementById('editStockRemaining').value);
    myProducts[productIndex].status = document.getElementById('editProductStatus').value;
    myProducts[productIndex].updated_at = new Date().toISOString();
    
    // Save to localStorage
    localStorage.setItem('radiate_seller_products', JSON.stringify(myProducts));
    
    // Show success message
    showNotification('✅ Produk berhasil diupdate!', 'success');
    
    // Close modal and reload products
    closeEditProductModal();
    await loadMyProducts();
}

// Delete product
function deleteProduct(productId) {
    if (!confirm('Yakin ingin menghapus produk ini?')) {
        return;
    }
    
    let myProducts = JSON.parse(localStorage.getItem('radiate_seller_products') || '[]');
    myProducts = myProducts.filter(p => p.product_id !== productId);
    localStorage.setItem('radiate_seller_products', JSON.stringify(myProducts));
    
    showNotification('✅ Produk berhasil dihapus!', 'success');
    loadMyProducts();
    loadStats();
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Show with animation
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', initDashboard);
