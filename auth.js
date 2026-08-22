// ==================== AUTHENTICATION SYSTEM ====================
// Radiate E-commerce - User Authentication & Session Management

// ==================== USER STORAGE ====================
const USERS_KEY = 'radiate_users';
const SESSION_KEY = 'radiate_session';

// ==================== HELPER FUNCTIONS ====================
function getUsers() {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : [];
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getSession() {
    const session = localStorage.getItem(SESSION_KEY);
    return session ? JSON.parse(session) : null;
}

function saveSession(user, rememberMe = false) {
    const session = {
        user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            accountType: user.accountType || 'personal',
            storeName: user.storeName || '',
            createdAt: user.createdAt
        },
        loginTime: new Date().toISOString(),
        rememberMe: rememberMe
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
    localStorage.removeItem(SESSION_KEY);
}

// ==================== REGISTRATION ====================
async function register(fullName, email, phone, password, accountType = 'personal', storeName = '') {
    try {
        const users = getUsers();
        
        // Check if email already exists
        const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (existingUser) {
            return {
                success: false,
                message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.'
            };
        }
        
        // Check if phone already exists
        const existingPhone = users.find(u => u.phone === phone);
        if (existingPhone) {
            return {
                success: false,
                message: 'Nomor telepon sudah terdaftar.'
            };
        }
        
        // Create new user
        const newUser = {
            id: generateUserId(),
            fullName: fullName,
            email: email.toLowerCase(),
            phone: phone,
            password: hashPassword(password),
            accountType: accountType, // 'personal' or 'business'
            createdAt: new Date().toISOString(),
            orders: [],
            favorites: [],
            // Business account fields
            storeName: accountType === 'business' ? storeName : '',
            businessInfo: accountType === 'business' ? {
                category: '',
                description: '',
                address: '',
                isLive: false,
                totalSales: 0,
                totalProducts: 0,
                rating: 0,
                followers: 0
            } : null
        };
        
        users.push(newUser);
        saveUsers(users);
        
        return {
            success: true,
            message: 'Registrasi berhasil!',
            user: {
                id: newUser.id,
                fullName: newUser.fullName,
                email: newUser.email
            }
        };
    } catch (error) {
        console.error('Registration error:', error);
        return {
            success: false,
            message: 'Terjadi kesalahan saat mendaftar. Silakan coba lagi.'
        };
    }
}

// ==================== LOGIN ====================
async function login(email, password, rememberMe = false) {
    try {
        const users = getUsers();
        
        // Find user by email
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (!user) {
            return {
                success: false,
                message: 'Email tidak terdaftar. Silakan daftar terlebih dahulu.'
            };
        }
        
        // Verify password
        if (!verifyPassword(password, user.password)) {
            return {
                success: false,
                message: 'Password salah. Silakan coba lagi.'
            };
        }
        
        // Create session
        saveSession(user, rememberMe);
        
        return {
            success: true,
            message: 'Login berhasil!',
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone
            }
        };
    } catch (error) {
        console.error('Login error:', error);
        return {
            success: false,
            message: 'Terjadi kesalahan saat login. Silakan coba lagi.'
        };
    }
}

// ==================== LOGOUT ====================
function logout() {
    clearSession();
    window.location.href = 'login.html';
}

// ==================== CHECK LOGIN STATUS ====================
function isLoggedIn() {
    const session = getSession();
    if (!session) return false;
    
    // Check if session is still valid (24 hours for non-remember, 30 days for remember)
    const loginTime = new Date(session.loginTime);
    const now = new Date();
    const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
    
    if (session.rememberMe) {
        // 30 days = 720 hours
        if (hoursDiff > 720) {
            clearSession();
            return false;
        }
    } else {
        // 24 hours
        if (hoursDiff > 24) {
            clearSession();
            return false;
        }
    }
    
    return true;
}

// ==================== GET CURRENT USER ====================
function getCurrentUser() {
    if (!isLoggedIn()) return null;
    
    const session = getSession();
    return session ? session.user : null;
}

// ==================== UPDATE USER PROFILE ====================
function updateUserProfile(updates) {
    const session = getSession();
    if (!session) return { success: false, message: 'Anda belum login' };
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1) {
        return { success: false, message: 'User tidak ditemukan' };
    }
    
    // Update user data
    users[userIndex] = { ...users[userIndex], ...updates };
    saveUsers(users);
    
    // Update session
    session.user = {
        ...session.user,
        ...updates
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    
    return { success: true, message: 'Profile berhasil diupdate' };
}

// ==================== ADD TO FAVORITES ====================
function toggleFavorite(productId) {
    const session = getSession();
    if (!session) return { success: false, message: 'Silakan login terlebih dahulu' };
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1) {
        return { success: false, message: 'User tidak ditemukan' };
    }
    
    const user = users[userIndex];
    if (!user.favorites) user.favorites = [];
    
    const favoriteIndex = user.favorites.indexOf(productId);
    
    if (favoriteIndex > -1) {
        // Remove from favorites
        user.favorites.splice(favoriteIndex, 1);
        saveUsers(users);
        return { success: true, message: 'Dihapus dari favorit', isFavorite: false };
    } else {
        // Add to favorites
        user.favorites.push(productId);
        saveUsers(users);
        return { success: true, message: 'Ditambahkan ke favorit', isFavorite: true };
    }
}

// ==================== GET USER FAVORITES ====================
function getUserFavorites() {
    const session = getSession();
    if (!session) return [];
    
    const users = getUsers();
    const user = users.find(u => u.id === session.user.id);
    
    return user && user.favorites ? user.favorites : [];
}

// ==================== PASSWORD UTILITIES ====================
function hashPassword(password) {
    // Simple hash function (in production, use bcrypt or similar)
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(36) + '_' + password.length;
}

function verifyPassword(password, hash) {
    return hashPassword(password) === hash;
}

// ==================== ID GENERATOR ====================
function generateUserId() {
    return 'USER_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ==================== REQUIRE LOGIN ====================
function requireLogin() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
        return false;
    }
    return true;
}

// ==================== INITIALIZE DEMO USERS ====================
function initializeDemoUsers() {
    const users = getUsers();
    
    // Create demo user if no users exist
    if (users.length === 0) {
        const demoUser = {
            id: 'USER_DEMO_001',
            fullName: 'Demo User',
            email: 'demo@radiate.com',
            phone: '081234567890',
            password: hashPassword('demo123'),
            createdAt: new Date().toISOString(),
            orders: [],
            favorites: []
        };
        
        users.push(demoUser);
        saveUsers(users);
        
        console.log('Demo user created:');
        console.log('Email: demo@radiate.com');
        console.log('Password: demo123');
    }
}

// Initialize demo users on load
initializeDemoUsers();

// ==================== BUSINESS ACCOUNT FUNCTIONS ====================
function isBusinessAccount() {
    const session = getSession();
    if (!session) return false;
    
    const users = getUsers();
    const user = users.find(u => u.id === session.user.id);
    
    return user && user.accountType === 'business';
}

function upgradeToBusinessAccount(storeName, category = '', description = '') {
    const session = getSession();
    if (!session) {
        return { success: false, message: 'Anda harus login terlebih dahulu' };
    }
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1) {
        return { success: false, message: 'User tidak ditemukan' };
    }
    
    // Check if already business account
    if (users[userIndex].accountType === 'business') {
        return { success: false, message: 'Akun sudah menjadi akun bisnis' };
    }
    
    // Upgrade to business
    users[userIndex].accountType = 'business';
    users[userIndex].storeName = storeName;
    users[userIndex].businessInfo = {
        category: category,
        description: description,
        address: '',
        isLive: false,
        totalSales: 0,
        totalProducts: 0,
        rating: 0,
        followers: 0,
        joinedDate: new Date().toISOString()
    };
    
    saveUsers(users);
    
    // Update session
    saveSession(users[userIndex], session.rememberMe);
    
    return { 
        success: true, 
        message: 'Berhasil upgrade ke akun bisnis!',
        user: users[userIndex]
    };
}

function updateBusinessInfo(businessInfo) {
    const session = getSession();
    if (!session) {
        return { success: false, message: 'Anda harus login terlebih dahulu' };
    }
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1) {
        return { success: false, message: 'User tidak ditemukan' };
    }
    
    if (users[userIndex].accountType !== 'business') {
        return { success: false, message: 'Hanya akun bisnis yang bisa update info bisnis' };
    }
    
    // Update business info
    users[userIndex].businessInfo = {
        ...users[userIndex].businessInfo,
        ...businessInfo
    };
    
    saveUsers(users);
    
    // Update session if store name changed
    if (businessInfo.storeName) {
        users[userIndex].storeName = businessInfo.storeName;
        saveSession(users[userIndex], session.rememberMe);
    }
    
    return { success: true, message: 'Info bisnis berhasil diupdate' };
}

function startLiveStreaming() {
    const session = getSession();
    if (!session) {
        return { success: false, message: 'Anda harus login terlebih dahulu' };
    }
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1 || users[userIndex].accountType !== 'business') {
        return { success: false, message: 'Hanya akun bisnis yang bisa live streaming' };
    }
    
    users[userIndex].businessInfo.isLive = true;
    users[userIndex].businessInfo.liveStartTime = new Date().toISOString();
    saveUsers(users);
    
    return { success: true, message: 'Live streaming dimulai!' };
}

function stopLiveStreaming() {
    const session = getSession();
    if (!session) {
        return { success: false, message: 'Anda harus login terlebih dahulu' };
    }
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === session.user.id);
    
    if (userIndex === -1) {
        return { success: false, message: 'User tidak ditemukan' };
    }
    
    if (users[userIndex].businessInfo) {
        users[userIndex].businessInfo.isLive = false;
        users[userIndex].businessInfo.liveEndTime = new Date().toISOString();
        saveUsers(users);
    }
    
    return { success: true, message: 'Live streaming berakhir' };
}

function getBusinessUsers() {
    const users = getUsers();
    return users.filter(u => u.accountType === 'business');
}

// Export functions for global use
if (typeof window !== 'undefined') {
    window.register = register;
    window.login = login;
    window.logout = logout;
    window.isLoggedIn = isLoggedIn;
    window.getCurrentUser = getCurrentUser;
    window.updateUserProfile = updateUserProfile;
    window.toggleFavorite = toggleFavorite;
    window.getUserFavorites = getUserFavorites;
    window.requireLogin = requireLogin;
    // Business functions
    window.isBusinessAccount = isBusinessAccount;
    window.upgradeToBusinessAccount = upgradeToBusinessAccount;
    window.updateBusinessInfo = updateBusinessInfo;
    window.startLiveStreaming = startLiveStreaming;
    window.stopLiveStreaming = stopLiveStreaming;
    window.getBusinessUsers = getBusinessUsers;
}

console.log('🔐 Auth system initialized');
