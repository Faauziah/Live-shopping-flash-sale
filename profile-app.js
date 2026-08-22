// ===== PROFILE PAGE APPLICATION =====
// Check if user is logged in
if (!isLoggedIn()) {
    window.location.href = 'login.html?redirect=profile.html';
}

// Get current user
const user = getCurrentUser();
let isEditing = false;
let originalData = {};

// ===== INITIALIZE =====
function initProfile() {
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Update navbar
    document.getElementById('userName').textContent = user.fullName.split(' ')[0];

    // Display user info
    loadUserData();
    
    // Load stats
    loadStats();

    // Load avatar
    loadAvatar();

    // Load business section
    loadBusinessSection();

    // Setup avatar upload
    document.getElementById('avatarInput').addEventListener('change', handleAvatarUpload);

    // Setup form submissions
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);
    document.getElementById('passwordForm').addEventListener('submit', handlePasswordChange);
}

// ===== LOAD USER DATA =====
function loadUserData() {
    // Display in card
    document.getElementById('displayName').textContent = user.fullName;
    document.getElementById('displayEmail').textContent = user.email;

    // Fill form
    document.getElementById('fullName').value = user.fullName;
    document.getElementById('email').value = user.email;
    document.getElementById('phone').value = user.phone || '';
    document.getElementById('address').value = user.address || '';
    document.getElementById('city').value = user.city || '';
    document.getElementById('postalCode').value = user.postalCode || '';

    // Store original data
    originalData = {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        postalCode: user.postalCode || ''
    };
}

// ===== LOAD STATS =====
function loadStats() {
    // Get orders
    const orders = getUserOrders();
    document.getElementById('totalOrders').textContent = orders.length;

    // Get favorites
    const favorites = user.favorites || [];
    document.getElementById('totalFavorites').textContent = favorites.length;

    // Get member since year
    const joinDate = new Date(user.createdAt || Date.now());
    document.getElementById('memberSince').textContent = joinDate.getFullYear();
}

// ===== AVATAR FUNCTIONS =====
function loadAvatar() {
    const avatarDisplay = document.getElementById('avatarDisplay');
    
    if (user.avatar) {
        // If user has uploaded avatar
        avatarDisplay.innerHTML = `<img src="${user.avatar}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover;">`;
    } else {
        // Show emoji or initials
        const initials = user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        avatarDisplay.textContent = initials;
        avatarDisplay.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        avatarDisplay.style.color = 'white';
        avatarDisplay.style.fontSize = '48px';
        avatarDisplay.style.fontWeight = '900';
        avatarDisplay.style.display = 'flex';
        avatarDisplay.style.alignItems = 'center';
        avatarDisplay.style.justifyContent = 'center';
    }
}

function handleAvatarUpload(event) {
    const file = event.target.files[0];
    
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
        showToast('❌ File harus berupa gambar!', 'error');
        return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        showToast('❌ Ukuran file maksimal 2MB!', 'error');
        return;
    }

    // Read and display image
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const avatarDisplay = document.getElementById('avatarDisplay');
        avatarDisplay.innerHTML = `<img src="${e.target.result}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover;">`;
        
        // Save to user data
        user.avatar = e.target.result;
        updateUserProfile(user);
        
        showToast('✅ Foto profil berhasil diupdate!', 'success');
    };

    reader.readAsDataURL(file);
}

// ===== EDIT MODE =====
function toggleEdit() {
    isEditing = !isEditing;
    
    const inputs = [
        'fullName', 'email', 'phone', 'address', 'city', 'postalCode'
    ];

    const editToggle = document.getElementById('editToggle');
    const formActions = document.getElementById('formActions');

    if (isEditing) {
        // Enable editing
        inputs.forEach(id => {
            document.getElementById(id).disabled = false;
        });
        editToggle.textContent = 'Batal';
        editToggle.style.background = '#f3f4f6';
        formActions.classList.remove('hidden');
    } else {
        // Disable editing and restore original data
        inputs.forEach(id => {
            document.getElementById(id).disabled = true;
            document.getElementById(id).value = originalData[id];
        });
        editToggle.textContent = 'Edit';
        editToggle.style.background = '';
        formActions.classList.add('hidden');
    }
}

function cancelEdit() {
    toggleEdit();
}

// ===== UPDATE PROFILE =====
function handleProfileUpdate(event) {
    event.preventDefault();

    // Get form data
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();
    const city = document.getElementById('city').value.trim();
    const postalCode = document.getElementById('postalCode').value.trim();

    // Validation
    if (!fullName) {
        showToast('❌ Nama lengkap harus diisi!', 'error');
        return;
    }

    if (!email || !isValidEmail(email)) {
        showToast('❌ Email tidak valid!', 'error');
        return;
    }

    if (phone && !isValidPhone(phone)) {
        showToast('❌ Nomor telepon tidak valid!', 'error');
        return;
    }

    // Update user data
    user.fullName = fullName;
    user.email = email;
    user.phone = phone;
    user.address = address;
    user.city = city;
    user.postalCode = postalCode;

    // Save to storage
    if (updateUserProfile(user)) {
        showToast('✅ Profil berhasil diperbarui!', 'success');
        
        // Update display
        document.getElementById('displayName').textContent = fullName;
        document.getElementById('displayEmail').textContent = email;
        document.getElementById('userName').textContent = fullName.split(' ')[0];
        
        // Update original data
        originalData = {
            fullName, email, phone, address, city, postalCode
        };
        
        // Exit edit mode
        toggleEdit();
        
        // Reload avatar (in case initials changed)
        loadAvatar();
    } else {
        showToast('❌ Gagal memperbarui profil!', 'error');
    }
}

// ===== PASSWORD CHANGE =====
function handlePasswordChange(event) {
    event.preventDefault();

    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validation
    if (!oldPassword || !newPassword || !confirmPassword) {
        showToast('❌ Semua field password harus diisi!', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('❌ Password baru minimal 6 karakter!', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('❌ Password baru tidak cocok!', 'error');
        return;
    }

    // Verify old password
    const hashedOldPassword = hashPassword(oldPassword);
    if (hashedOldPassword !== user.password) {
        showToast('❌ Password lama tidak sesuai!', 'error');
        return;
    }

    // Update password
    user.password = hashPassword(newPassword);
    
    if (updateUserProfile(user)) {
        showToast('✅ Password berhasil diubah!', 'success');
        
        // Clear form
        document.getElementById('oldPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    } else {
        showToast('❌ Gagal mengubah password!', 'error');
    }
}

// ===== DELETE ACCOUNT =====
function deleteAccount() {
    const confirmText = prompt('⚠️ PERINGATAN!\n\nUntuk menghapus akun, ketik "HAPUS AKUN" (huruf besar semua)');
    
    if (confirmText !== 'HAPUS AKUN') {
        if (confirmText !== null) {
            showToast('❌ Konfirmasi tidak sesuai!', 'error');
        }
        return;
    }

    const finalConfirm = confirm('Yakin ingin menghapus akun?\n\nSemua data akan hilang permanen dan tidak dapat dikembalikan!');
    
    if (!finalConfirm) return;

    // Get users from storage
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    
    // Remove current user
    const updatedUsers = users.filter(u => u.email !== user.email);
    
    // Save back
    localStorage.setItem('radiate_users', JSON.stringify(updatedUsers));
    
    // Clear session
    logout();
    
    showToast('✅ Akun berhasil dihapus', 'success');
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// ===== VALIDATION HELPERS =====
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function isValidPhone(phone) {
    const re = /^[\d\s\-\+\(\)]{10,}$/;
    return re.test(phone);
}

// ===== HASH PASSWORD (simple hash for demo) =====
function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString();
}

// ===== TOAST NOTIFICATION =====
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
    
    // Set color based on type
    if (type === 'error') {
        toast.style.background = 'var(--color-danger)';
    } else if (type === 'warning') {
        toast.style.background = 'var(--color-accent-orange)';
    } else {
        toast.style.background = 'var(--color-success)';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== BUSINESS ACCOUNT FUNCTIONS =====
function loadBusinessSection() {
    const upgradeSection = document.getElementById('upgradeSection');
    const businessInfoSection = document.getElementById('businessInfoSection');
    
    // Check if user has business account
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    const currentUser = users.find(u => u.id === user.id);
    
    if (currentUser && currentUser.accountType === 'business') {
        // Show business info
        upgradeSection.classList.add('hidden');
        businessInfoSection.classList.remove('hidden');
        
        // Update business info
        document.getElementById('currentStoreName').textContent = currentUser.storeName || 'Toko';
        
        if (currentUser.businessInfo) {
            document.getElementById('businessSales').textContent = currentUser.businessInfo.totalSales || 0;
            document.getElementById('businessProducts').textContent = currentUser.businessInfo.totalProducts || 0;
            document.getElementById('businessFollowers').textContent = currentUser.businessInfo.followers || 0;
        }
    } else {
        // Show upgrade section
        upgradeSection.classList.remove('hidden');
        businessInfoSection.classList.add('hidden');
    }
}

function handleUpgrade(event) {
    event.preventDefault();
    
    const storeName = document.getElementById('upgradeStoreName').value.trim();
    const category = document.getElementById('upgradeCategory').value;
    const description = document.getElementById('upgradeDescription').value.trim();
    
    if (storeName.length < 3) {
        showToast('❌ Nama toko minimal 3 karakter!', 'error');
        return;
    }
    
    // Upgrade to business account
    const result = upgradeToBusinessAccount(storeName, category, description);
    
    if (result.success) {
        showToast('🎉 Selamat! Akun Anda berhasil di-upgrade ke Akun Bisnis!', 'success');
        
        // Reload page after 2 seconds
        setTimeout(() => {
            window.location.reload();
        }, 2000);
    } else {
        showToast('❌ ' + result.message, 'error');
    }
}

function goLiveFromProfile() {
    // Check if already live
    const users = JSON.parse(localStorage.getItem('radiate_users') || '[]');
    const currentUser = users.find(u => u.id === user.id);
    
    if (currentUser && currentUser.businessInfo && currentUser.businessInfo.isLive) {
        // Already live, go to control panel
        window.location.href = 'live-seller.html';
    } else {
        // Start live
        if (confirm('Mulai live streaming sekarang?')) {
            const result = startLiveStreaming();
            
            if (result.success) {
                window.location.href = 'live-seller.html';
            } else {
                showToast('❌ ' + result.message, 'error');
            }
        }
    }
}

// ===== INITIALIZE ON LOAD =====
initProfile();
