// ==================== ORDER & CART MANAGEMENT SYSTEM ====================
// Radiate E-commerce - Shopping Cart & Order Processing

// ==================== STORAGE KEYS ====================
const CART_KEY = 'radiate_cart';
const ORDERS_KEY = 'radiate_orders';

// ==================== CART MANAGEMENT ====================

function getCart() {
    const cart = localStorage.getItem(CART_KEY);
    return cart ? JSON.parse(cart) : [];
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadgeGlobal();
}

function addToCartSystem(product, quantity = 1) {
    if (!isLoggedIn()) {
        return {
            success: false,
            message: 'Silakan login terlebih dahulu'
        };
    }

    const cart = getCart();
    const existingItem = cart.find(item => item.product_id === product.product_id);

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            ...product,
            quantity: quantity,
            addedAt: new Date().toISOString()
        });
    }

    saveCart(cart);
    return {
        success: true,
        message: `${product.product_name} ditambahkan ke keranjang`
    };
}

function updateCartQuantity(productId, change) {
    const cart = getCart();
    const item = cart.find(i => i.product_id === productId);

    if (item) {
        item.quantity += change;
        
        if (item.quantity <= 0) {
            removeCartItem(productId);
        } else {
            saveCart(cart);
        }
    }
}

function removeCartItem(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.product_id !== productId);
    saveCart(cart);
}

function clearCart() {
    localStorage.removeItem(CART_KEY);
    updateCartBadgeGlobal();
}

function getCartTotal() {
    const cart = getCart();
    return cart.reduce((sum, item) => sum + (item.flash_price * item.quantity), 0);
}

function getCartCount() {
    const cart = getCart();
    return cart.reduce((sum, item) => sum + item.quantity, 0);
}

function updateCartBadgeGlobal() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
        const count = getCartCount();
        badge.textContent = count;
    }
}

// ==================== ORDER MANAGEMENT ====================

function getOrders() {
    const orders = localStorage.getItem(ORDERS_KEY);
    return orders ? JSON.parse(orders) : [];
}

function saveOrder(order) {
    const orders = getOrders();
    orders.unshift(order); // Add to beginning
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function createOrder(shippingInfo, paymentMethod) {
    if (!isLoggedIn()) {
        return {
            success: false,
            message: 'Anda harus login terlebih dahulu'
        };
    }

    const cart = getCart();
    if (cart.length === 0) {
        return {
            success: false,
            message: 'Keranjang kosong'
        };
    }

    const user = getCurrentUser();
    const subtotal = cart.reduce((sum, item) => sum + (item.flash_price * item.quantity), 0);
    const shipping = subtotal > 100000 ? 0 : 15000;
    const total = subtotal + shipping;

    const order = {
        orderId: generateOrderId(),
        userId: user.id,
        userName: user.fullName,
        userEmail: user.email,
        items: cart.map(item => ({
            product_id: item.product_id,
            product_name: item.product_name,
            brand: item.brand,
            image_url: item.image_url,
            flash_price: item.flash_price,
            original_price: item.original_price,
            discount_percent: item.discount_percent,
            quantity: item.quantity,
            subtotal: item.flash_price * item.quantity
        })),
        shippingInfo: shippingInfo,
        paymentMethod: paymentMethod,
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        status: 'pending', // pending, processing, shipped, delivered, cancelled
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    saveOrder(order);
    clearCart();

    return {
        success: true,
        message: 'Pesanan berhasil dibuat',
        order: order
    };
}

function getOrderById(orderId) {
    const orders = getOrders();
    return orders.find(order => order.orderId === orderId);
}

function getUserOrders() {
    if (!isLoggedIn()) return [];
    
    const user = getCurrentUser();
    const orders = getOrders();
    return orders.filter(order => order.userId === user.id);
}

function updateOrderStatus(orderId, newStatus) {
    const orders = getOrders();
    const order = orders.find(o => o.orderId === orderId);
    
    if (order) {
        order.status = newStatus;
        order.updatedAt = new Date().toISOString();
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        return { success: true, message: 'Status pesanan diperbarui' };
    }
    
    return { success: false, message: 'Pesanan tidak ditemukan' };
}

function cancelOrder(orderId) {
    return updateOrderStatus(orderId, 'cancelled');
}

// ==================== UTILITY FUNCTIONS ====================

function generateOrderId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9).toUpperCase();
    return `ORD-${timestamp}-${random}`;
}

function formatOrderDate(isoString) {
    const date = new Date(isoString);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('id-ID', options);
}

function getOrderStatusText(status) {
    const statusMap = {
        'pending': 'Menunggu Pembayaran',
        'processing': 'Sedang Diproses',
        'shipped': 'Sedang Dikirim',
        'delivered': 'Selesai',
        'cancelled': 'Dibatalkan'
    };
    return statusMap[status] || status;
}

function getOrderStatusColor(status) {
    const colorMap = {
        'pending': '#FFA500',
        'processing': '#2196F3',
        'shipped': '#9C27B0',
        'delivered': '#4CAF50',
        'cancelled': '#F44336'
    };
    return colorMap[status] || '#666';
}

// ==================== SHIPPING CALCULATOR ====================

function calculateShipping(subtotal, province = 'Jawa Barat') {
    // Free shipping for orders > 100k
    if (subtotal > 100000) return 0;
    
    // Basic shipping rates by province
    const shippingRates = {
        'DKI Jakarta': 10000,
        'Jawa Barat': 15000,
        'Jawa Tengah': 20000,
        'Jawa Timur': 20000,
        'Banten': 12000,
        'Bali': 25000,
        'Sumatra': 30000,
        'Kalimantan': 35000,
        'Sulawesi': 40000,
        'Papua': 50000
    };
    
    return shippingRates[province] || 15000;
}

// ==================== PAYMENT METHODS ====================

function getPaymentMethods() {
    return [
        {
            id: 'bank_transfer',
            name: 'Transfer Bank',
            icon: '🏦',
            description: 'BCA, Mandiri, BNI, BRI',
            fee: 0
        },
        {
            id: 'gopay',
            name: 'GoPay',
            icon: '💚',
            description: 'Bayar dengan GoPay',
            fee: 0
        },
        {
            id: 'ovo',
            name: 'OVO',
            icon: '💜',
            description: 'Bayar dengan OVO',
            fee: 0
        },
        {
            id: 'dana',
            name: 'DANA',
            icon: '💙',
            description: 'Bayar dengan DANA',
            fee: 0
        },
        {
            id: 'shopeepay',
            name: 'ShopeePay',
            icon: '🧡',
            description: 'Bayar dengan ShopeePay',
            fee: 0
        },
        {
            id: 'cod',
            name: 'COD (Bayar di Tempat)',
            icon: '💵',
            description: 'Bayar saat barang diterima',
            fee: 5000
        }
    ];
}

// ==================== INITIALIZE ====================

// Update cart badge on page load
document.addEventListener('DOMContentLoaded', function() {
    updateCartBadgeGlobal();
});

// Export functions
if (typeof window !== 'undefined') {
    window.getCart = getCart;
    window.saveCart = saveCart;
    window.addToCartSystem = addToCartSystem;
    window.updateCartQuantity = updateCartQuantity;
    window.removeCartItem = removeCartItem;
    window.clearCart = clearCart;
    window.getCartTotal = getCartTotal;
    window.getCartCount = getCartCount;
    window.updateCartBadgeGlobal = updateCartBadgeGlobal;
    
    window.getOrders = getOrders;
    window.createOrder = createOrder;
    window.getOrderById = getOrderById;
    window.getUserOrders = getUserOrders;
    window.updateOrderStatus = updateOrderStatus;
    window.cancelOrder = cancelOrder;
    
    window.formatOrderDate = formatOrderDate;
    window.getOrderStatusText = getOrderStatusText;
    window.getOrderStatusColor = getOrderStatusColor;
    window.calculateShipping = calculateShipping;
    window.getPaymentMethods = getPaymentMethods;
}

console.log('🛒 Order & Cart system initialized');
