// ===== ORDERS PAGE APPLICATION =====
// Check if user is logged in
if (!isLoggedIn()) {
    window.location.href = 'login.html?redirect=orders.html';
}

// Update auth UI
const user = getCurrentUser();
if (user) {
    document.getElementById('userName').textContent = user.fullName.split(' ')[0];
}

let currentFilter = 'all';

// ===== LOAD ORDERS =====
function loadOrders() {
    const orders = getUserOrders();
    const ordersContent = document.getElementById('ordersContent');

    const filteredOrders = currentFilter === 'all' 
        ? orders 
        : orders.filter(order => order.status === currentFilter);

    if (filteredOrders.length === 0) {
        ordersContent.innerHTML = `
            <div class="empty-orders">
                <div class="empty-icon">📦</div>
                <h2 class="empty-title">Belum Ada Pesanan</h2>
                <p class="empty-text">Yuk, mulai belanja dan temukan produk flash sale terbaik!</p>
                <button class="shop-btn" onclick="window.location.href='index.html'" style="animation: pulse 2s infinite;">
                    ✨ Mulai Belanja
                </button>
            </div>
        `;
        return;
    }

    renderOrders(filteredOrders);
}

// ===== RENDER ORDERS =====
function renderOrders(filteredOrders) {
    const ordersContent = document.getElementById('ordersContent');

    ordersContent.innerHTML = filteredOrders.map((order, index) => `
        <div class="order-card" style="animation-delay: ${index * 0.1}s">
            <div class="order-header">
                <div class="order-id-date">
                    <div class="order-id">🎫 Order #${order.orderId}</div>
                    <div class="order-date">📅 ${formatOrderDate(order.createdAt)}</div>
                </div>
                <div class="order-status" style="background: ${getOrderStatusColor(order.status)}">
                    ${getStatusIcon(order.status)} ${getOrderStatusText(order.status)}
                </div>
            </div>

            <div class="order-items">
                ${order.items.slice(0, 2).map(item => `
                    <div class="order-item">
                        <img src="${item.image_url}" alt="${item.product_name}" class="order-item-img">
                        <div class="order-item-details">
                            <div class="order-item-name">${item.product_name}</div>
                            <div class="order-item-meta">${item.quantity}x ${formatCurrency(item.flash_price)}</div>
                        </div>
                    </div>
                `).join('')}
                ${order.items.length > 2 ? `
                    <div style="text-align: center; color: var(--color-text-light); font-size: 14px; margin-top: var(--spacing-sm);">
                        +${order.items.length - 2} produk lainnya
                    </div>
                ` : ''}
            </div>

            <div class="order-footer">
                <div class="order-total">
                    <div class="total-label">Total Belanja</div>
                    <div class="total-amount">${formatCurrency(order.total)}</div>
                </div>
                <div class="order-actions">
                    ${order.status === 'pending' ? `
                        <button class="order-btn primary" onclick="payOrder('${order.orderId}')">💳 Bayar</button>
                        <button class="order-btn" onclick="cancelOrderConfirm('${order.orderId}')">❌ Batalkan</button>
                    ` : ''}
                    ${order.status === 'delivered' ? `
                        <button class="order-btn primary" onclick="reorder('${order.orderId}')">🔄 Beli Lagi</button>
                    ` : ''}
                    <button class="order-btn" onclick="viewOrderDetail('${order.orderId}')">👁️ Detail</button>
                </div>
            </div>
        </div>
    `).join('');
}

// ===== FILTER ORDERS =====
function filterOrders(status) {
    currentFilter = status;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    loadOrders();
}

// ===== GET STATUS ICON =====
function getStatusIcon(status) {
    const icons = {
        'pending': '⏳',
        'processing': '⚙️',
        'shipped': '🚚',
        'delivered': '✅',
        'cancelled': '🚫'
    };
    return icons[status] || '📦';
}

// ===== PAY ORDER =====
function payOrder(orderId) {
    // Add loading animation to button
    event.target.innerHTML = '⏳ Memproses...';
    event.target.disabled = true;
    
    showToast('Mengalihkan ke halaman pembayaran...', 'success');
    setTimeout(() => {
        // In real app, redirect to payment gateway
        updateOrderStatus(orderId, 'processing');
        showToast('🎉 Pembayaran berhasil! Pesanan sedang diproses.', 'success');
        loadOrders();
    }, 1500);
}

// ===== CANCEL ORDER =====
function cancelOrderConfirm(orderId) {
    if (confirm('⚠️ Yakin ingin membatalkan pesanan ini?\n\nSetelah dibatalkan, pesanan tidak dapat dikembalikan.')) {
        // Add loading animation
        event.target.innerHTML = '⏳ Membatalkan...';
        event.target.disabled = true;
        
        setTimeout(() => {
            cancelOrder(orderId);
            showToast('✅ Pesanan berhasil dibatalkan', 'success');
            loadOrders();
        }, 800);
    }
}

// ===== REORDER =====
function reorder(orderId) {
    const order = getOrderById(orderId);
    if (order) {
        // Add loading animation
        event.target.innerHTML = '⏳ Menambahkan...';
        event.target.disabled = true;
        
        // Add all items back to cart
        order.items.forEach(item => {
            addToCartSystem(item, item.quantity);
        });
        showToast('🎉 Produk ditambahkan ke keranjang!', 'success');
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 1500);
    }
}

// ===== VIEW ORDER DETAIL =====
function viewOrderDetail(orderId) {
    const order = getOrderById(orderId);
    if (!order) {
        showToast('❌ Pesanan tidak ditemukan', 'error');
        return;
    }

    const modal = document.getElementById('orderModal');
    const modalBody = document.getElementById('modalBody');

    // Generate tracking timeline based on status
    const trackingSteps = generateTrackingSteps(order);

    modalBody.innerHTML = `
        <!-- Order Info -->
        <div class="detail-section">
            <div class="section-title">📋 Informasi Pesanan</div>
            <div class="info-grid">
                <div class="info-card">
                    <div class="info-label">Nomor Pesanan</div>
                    <div class="info-value">#${order.orderId}</div>
                </div>
                <div class="info-card">
                    <div class="info-label">Tanggal Pesanan</div>
                    <div class="info-value">${formatOrderDate(order.createdAt)}</div>
                </div>
                <div class="info-card">
                    <div class="info-label">Status</div>
                    <div class="info-value" style="color: ${getOrderStatusColor(order.status)}">
                        ${getStatusIcon(order.status)} ${getOrderStatusText(order.status)}
                    </div>
                </div>
                <div class="info-card">
                    <div class="info-label">Metode Pembayaran</div>
                    <div class="info-value">${getPaymentMethodName(order.paymentMethod)}</div>
                </div>
            </div>
        </div>

        <!-- Tracking -->
        <div class="detail-section">
            <div class="section-title">🚚 Status Pengiriman</div>
            <div class="tracking-timeline">
                ${trackingSteps.map(step => `
                    <div class="tracking-item ${step.active ? 'active' : ''}">
                        <div class="tracking-date">${step.date}</div>
                        <div class="tracking-status">${step.status}</div>
                        <div class="tracking-description">${step.description}</div>
                    </div>
                `).join('')}
            </div>
        </div>

        <!-- Products -->
        <div class="detail-section">
            <div class="section-title">🛍️ Produk (${order.items.length} item)</div>
            <div class="product-list-modal">
                ${order.items.map(item => `
                    <div class="product-item-modal">
                        <img src="${item.image_url}" alt="${item.product_name}" class="product-img-modal">
                        <div class="product-details-modal">
                            <div class="product-name-modal">${item.product_name}</div>
                            <div style="color: var(--color-text-light); font-size: 14px; margin: 4px 0;">
                                ${item.quantity}x ${formatCurrency(item.flash_price)}
                            </div>
                            <div class="product-price-modal">
                                Subtotal: ${formatCurrency(item.quantity * item.flash_price)}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>

        <!-- Shipping Address -->
        <div class="detail-section">
            <div class="section-title">📍 Alamat Pengiriman</div>
            <div class="shipping-address">
                <strong>${order.shippingInfo.receiverName}</strong><br>
                ${order.shippingInfo.phone}<br><br>
                ${order.shippingInfo.address}<br>
                ${order.shippingInfo.province}, ${order.shippingInfo.postalCode}<br>
                ${order.shippingInfo.notes ? `<br><em>Catatan: ${order.shippingInfo.notes}</em>` : ''}
            </div>
        </div>

        <!-- Payment Summary -->
        <div class="detail-section">
            <div class="section-title">💰 Rincian Pembayaran</div>
            <div style="display: flex; flex-direction: column; gap: 8px;">
                <div style="display: flex; justify-content: space-between;">
                    <span>Subtotal Produk</span>
                    <span>${formatCurrency(order.subtotal)}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span>Ongkos Kirim</span>
                    <span>${formatCurrency(order.shippingCost)}</span>
                </div>
                ${order.paymentFee > 0 ? `
                    <div style="display: flex; justify-content: space-between;">
                        <span>Biaya Pembayaran</span>
                        <span>${formatCurrency(order.paymentFee)}</span>
                    </div>
                ` : ''}
                <div style="border-top: 2px solid #E0E0E0; margin-top: 8px; padding-top: 8px;"></div>
                <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 18px;">
                    <span>Total</span>
                    <span style="color: var(--color-primary);">${formatCurrency(order.total)}</span>
                </div>
            </div>
        </div>

        <!-- Actions -->
        <div class="modal-actions">
            ${order.status === 'pending' ? `
                <button class="order-btn primary" style="flex: 1;" onclick="payOrderFromModal('${order.orderId}')">
                    💳 Bayar Sekarang
                </button>
                <button class="order-btn" onclick="cancelOrderFromModal('${order.orderId}')">
                    ❌ Batalkan Pesanan
                </button>
            ` : ''}
            ${order.status === 'processing' || order.status === 'shipped' ? `
                <button class="order-btn primary" style="flex: 1;" onclick="contactSupport('${order.orderId}')">
                    💬 Hubungi Penjual
                </button>
            ` : ''}
            ${order.status === 'delivered' ? `
                <button class="order-btn primary" style="flex: 1;" onclick="reorderFromModal('${order.orderId}')">
                    🔄 Beli Lagi
                </button>
                <button class="order-btn" onclick="leaveReview('${order.orderId}')">
                    ⭐ Beri Ulasan
                </button>
            ` : ''}
            ${order.status === 'cancelled' ? `
                <button class="order-btn primary" style="flex: 1;" onclick="reorderFromModal('${order.orderId}')">
                    🔄 Pesan Lagi
                </button>
            ` : ''}
        </div>
    `;

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// ===== GENERATE TRACKING STEPS =====
function generateTrackingSteps(order) {
    const steps = [
        {
            status: 'Pesanan Dibuat',
            description: 'Pesanan Anda telah berhasil dibuat',
            date: formatOrderDate(order.createdAt),
            active: true
        }
    ];

    if (order.status === 'pending') {
        steps.push({
            status: 'Menunggu Pembayaran',
            description: 'Silakan selesaikan pembayaran Anda',
            date: 'Sedang berlangsung',
            active: true
        });
    }

    if (order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered') {
        steps.push({
            status: 'Pembayaran Diterima',
            description: 'Pembayaran telah dikonfirmasi',
            date: formatOrderDate(order.createdAt),
            active: true
        });
        steps.push({
            status: 'Pesanan Diproses',
            description: 'Pesanan sedang dikemas oleh penjual',
            date: 'Sedang berlangsung',
            active: true
        });
    }

    if (order.status === 'shipped' || order.status === 'delivered') {
        steps.push({
            status: 'Pesanan Dikirim',
            description: 'Pesanan dalam perjalanan ke alamat tujuan',
            date: 'Dalam pengiriman',
            active: true
        });
    }

    if (order.status === 'delivered') {
        steps.push({
            status: 'Pesanan Diterima',
            description: 'Pesanan telah sampai di tujuan',
            date: 'Selesai',
            active: true
        });
    }

    if (order.status === 'cancelled') {
        steps.push({
            status: 'Pesanan Dibatalkan',
            description: 'Pesanan telah dibatalkan',
            date: formatOrderDate(order.createdAt),
            active: true
        });
    }

    return steps;
}

// ===== GET PAYMENT METHOD NAME =====
function getPaymentMethodName(methodId) {
    const methods = getPaymentMethods();
    const method = methods.find(m => m.id === methodId);
    return method ? method.name : methodId;
}

// ===== MODAL FUNCTIONS =====
function closeModal() {
    const modal = document.getElementById('orderModal');
    modal.classList.remove('show');
    document.body.style.overflow = 'auto';
}

function payOrderFromModal(orderId) {
    closeModal();
    setTimeout(() => {
        updateOrderStatus(orderId, 'processing');
        showToast('🎉 Pembayaran berhasil! Pesanan sedang diproses.', 'success');
        loadOrders();
    }, 500);
}

function cancelOrderFromModal(orderId) {
    if (confirm('⚠️ Yakin ingin membatalkan pesanan ini?\n\nSetelah dibatalkan, pesanan tidak dapat dikembalikan.')) {
        cancelOrder(orderId);
        showToast('✅ Pesanan berhasil dibatalkan', 'success');
        closeModal();
        loadOrders();
    }
}

function reorderFromModal(orderId) {
    closeModal();
    const order = getOrderById(orderId);
    if (order) {
        order.items.forEach(item => {
            addToCartSystem(item, item.quantity);
        });
        showToast('🎉 Produk ditambahkan ke keranjang!', 'success');
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 1500);
    }
}

function contactSupport(orderId) {
    alert(`📞 Hubungi Customer Service\n\nNomor Pesanan: #${orderId}\n\n📱 WhatsApp: +62 812-3456-7890\n📧 Email: support@radiate.com\n⏰ Senin-Jumat: 09.00-18.00 WIB`);
}

function leaveReview(orderId) {
    alert('⭐ Fitur ulasan akan segera hadir!\n\nTerima kasih telah berbelanja di Radiate.');
}

// ===== CLOSE MODAL WITH ESC/OUTSIDE CLICK =====
document.addEventListener('click', function(event) {
    const modal = document.getElementById('orderModal');
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});

// ===== UTILITY FUNCTIONS =====
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

function showToast(message, type = 'success') {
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
    toast.style.background = type === 'error' ? 'var(--color-danger)' : 'var(--color-success)';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== INITIALIZE =====
loadOrders();
