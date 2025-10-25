// Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();
tg.enableClosingConfirmation();

// API URL
const API_URL = window.location.origin;

// App State
let currentUser = null;
let rewards = [];
let transactions = [];
let stores = [];
let promotions = [];

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Get Telegram user data
        const telegramUser = tg.initDataUnsafe.user;
        
        if (!telegramUser) {
            showError('Ошибка инициализации Telegram');
            return;
        }

        // Load user data
        await loadUserData(telegramUser.id);
        
        // Load all data
        await Promise.all([
            loadRewards(),
            loadTransactions(),
            loadStores(),
            loadPromotions()
        ]);

        // Setup event listeners
        setupEventListeners();

        // Hide loader and show content
        document.getElementById('loader').style.display = 'none';
        document.getElementById('main-content').style.display = 'block';

        // Set Telegram theme colors
        applyTelegramTheme();
        
    } catch (error) {
        console.error('Initialization error:', error);
        showError('Ошибка загрузки приложения');
    }
});

// Apply Telegram theme
function applyTelegramTheme() {
    const root = document.documentElement;
    
    if (tg.themeParams.bg_color) {
        root.style.setProperty('--tg-theme-bg-color', tg.themeParams.bg_color);
    }
    if (tg.themeParams.text_color) {
        root.style.setProperty('--tg-theme-text-color', tg.themeParams.text_color);
    }
    if (tg.themeParams.button_color) {
        root.style.setProperty('--tg-theme-button-color', tg.themeParams.button_color);
    }
    if (tg.themeParams.secondary_bg_color) {
        root.style.setProperty('--tg-theme-secondary-bg-color', tg.themeParams.secondary_bg_color);
    }
}

// Load User Data
async function loadUserData(telegramId) {
    try {
        const response = await fetch(`${API_URL}/api/user/${telegramId}`);
        if (!response.ok) throw new Error('User not found');
        
        currentUser = await response.json();
        updateBalance(currentUser.balance);
        updateUserProfile();
        
    } catch (error) {
        console.error('Error loading user:', error);
    }
}

// Update Balance Display
function updateBalance(balance) {
    const balanceElement = document.getElementById('balance');
    
    // Animate balance change
    const currentBalance = parseInt(balanceElement.textContent) || 0;
    const targetBalance = balance;
    const duration = 1000;
    const steps = 30;
    const stepValue = (targetBalance - currentBalance) / steps;
    let currentStep = 0;

    const interval = setInterval(() => {
        currentStep++;
        const newValue = Math.round(currentBalance + (stepValue * currentStep));
        balanceElement.textContent = newValue.toLocaleString();
        
        if (currentStep >= steps) {
            clearInterval(interval);
            balanceElement.textContent = targetBalance.toLocaleString();
        }
    }, duration / steps);
}

// Update User Profile
function updateUserProfile() {
    if (!currentUser) return;
    
    const telegramUser = tg.initDataUnsafe.user;
    const userName = telegramUser.first_name + (telegramUser.last_name ? ' ' + telegramUser.last_name : '');
    
    document.getElementById('user-name').textContent = userName;
    document.getElementById('user-id').textContent = `ID: ${currentUser.telegram_id}`;
    document.getElementById('user-avatar').textContent = userName.charAt(0);
    
    if (currentUser.phone) {
        document.getElementById('phone').value = currentUser.phone;
    }
    if (currentUser.email) {
        document.getElementById('email').value = currentUser.email;
    }
}

// Load Rewards
async function loadRewards() {
    try {
        const response = await fetch(`${API_URL}/api/rewards`);
        rewards = await response.json();
        renderRewards();
    } catch (error) {
        console.error('Error loading rewards:', error);
    }
}

// Render Rewards
function renderRewards(filter = 'all') {
    const rewardsList = document.getElementById('rewards-list');
    
    const filteredRewards = filter === 'all' 
        ? rewards 
        : rewards.filter(r => r.category === filter);
    
    if (filteredRewards.length === 0) {
        rewardsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🎁</div><p>Награды не найдены</p></div>';
        return;
    }
    
    rewardsList.innerHTML = filteredRewards.map(reward => `
        <div class="reward-card" onclick="showRewardDetails(${reward.id})">
            <div class="reward-header">
                <div class="reward-info">
                    <h3>${reward.title}</h3>
                    <span class="reward-category">${getCategoryName(reward.category)}</span>
                </div>
                <div class="reward-points">
                    <div class="points-badge">${reward.points_cost}</div>
                </div>
            </div>
            <p class="reward-description">${reward.description || ''}</p>
            <div class="reward-footer">
                ${getStockInfo(reward)}
                <button class="btn-redeem" ${canRedeem(reward) ? '' : 'disabled'} onclick="event.stopPropagation(); redeemReward(${reward.id})">
                    ${canRedeem(reward) ? 'Обменять' : 'Недостаточно баллов'}
                </button>
            </div>
        </div>
    `).join('');
}

function getCategoryName(category) {
    const categories = {
        discount: 'Скидка',
        product: 'Товар',
        merch: 'Мерч'
    };
    return categories[category] || category;
}

function getStockInfo(reward) {
    if (reward.stock === -1) {
        return '<span class="stock-info">♾️ Всегда в наличии</span>';
    }
    if (reward.stock === 0) {
        return '<span class="stock-info low">❌ Закончилось</span>';
    }
    if (reward.stock < 10) {
        return `<span class="stock-info low">⚠️ Осталось: ${reward.stock}</span>`;
    }
    return `<span class="stock-info">✅ В наличии: ${reward.stock}</span>`;
}

function canRedeem(reward) {
    return currentUser && currentUser.balance >= reward.points_cost && reward.stock !== 0;
}

// Show Reward Details
function showRewardDetails(rewardId) {
    const reward = rewards.find(r => r.id === rewardId);
    if (!reward) return;
    
    const modal = document.getElementById('reward-modal');
    const details = document.getElementById('reward-details');
    
    details.innerHTML = `
        <h2>${reward.title}</h2>
        <div style="text-align: center; margin: 20px 0;">
            <div class="points-badge" style="font-size: 24px; padding: 12px 20px;">
                ${reward.points_cost} баллов
            </div>
        </div>
        <p style="margin-bottom: 16px;">${reward.description || 'Описание отсутствует'}</p>
        <div style="background: var(--gray-100); padding: 16px; border-radius: 12px; margin-bottom: 16px;">
            ${getStockInfo(reward)}
        </div>
        <button class="btn btn-primary" ${canRedeem(reward) ? '' : 'disabled'} onclick="redeemReward(${reward.id}); closeModal('reward-modal')">
            ${canRedeem(reward) ? 'Обменять баллы' : 'Недостаточно баллов'}
        </button>
    `;
    
    modal.classList.add('show');
}

// Redeem Reward
async function redeemReward(rewardId) {
    if (!currentUser) return;
    
    const reward = rewards.find(r => r.id === rewardId);
    if (!reward || !canRedeem(reward)) {
        tg.showAlert('Недостаточно баллов для обмена');
        return;
    }
    
    tg.showConfirm(
        `Обменять ${reward.points_cost} баллов на "${reward.title}"?`,
        async (confirmed) => {
            if (!confirmed) return;
            
            try {
                const response = await fetch(`${API_URL}/api/redeem`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        telegramId: currentUser.telegram_id,
                        rewardId: rewardId
                    })
                });
                
                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || 'Ошибка обмена');
                }
                
                const result = await response.json();
                
                // Update balance
                currentUser.balance = result.newBalance;
                updateBalance(result.newBalance);
                
                // Show QR code
                showRedemptionQR(result.qrCode, reward, result.redemptionId);
                
                // Reload data
                await Promise.all([loadRewards(), loadTransactions()]);
                
                tg.showAlert('✅ Награда успешно получена! Покажите QR-код на кассе.');
                
            } catch (error) {
                console.error('Redeem error:', error);
                tg.showAlert(`Ошибка: ${error.message}`);
            }
        }
    );
}

// Show Redemption QR
function showRedemptionQR(qrCode, reward, redemptionId) {
    const modal = document.getElementById('redemption-modal');
    const qrDisplay = document.getElementById('redemption-qr-display');
    const info = document.getElementById('redemption-info');
    
    qrDisplay.innerHTML = `<img src="${qrCode}" alt="QR Code" />`;
    info.innerHTML = `
        <p><strong>Награда:</strong> ${reward.title}</p>
        <p><strong>Стоимость:</strong> ${reward.points_cost} баллов</p>
        <p><strong>ID:</strong> ${redemptionId}</p>
        <p style="margin-top: 12px; font-size: 12px; color: var(--gray-600);">
            Покажите этот QR-код кассиру для получения награды
        </p>
    `;
    
    modal.classList.add('show');
}

// Load Transactions
async function loadTransactions() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`${API_URL}/api/transactions/${currentUser.telegram_id}`);
        transactions = await response.json();
        renderTransactions();
        updateStats();
    } catch (error) {
        console.error('Error loading transactions:', error);
    }
}

// Render Transactions
function renderTransactions() {
    const transactionsList = document.getElementById('transactions-list');
    
    if (transactions.length === 0) {
        transactionsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📊</div><p>История пуста</p></div>';
        return;
    }
    
    transactionsList.innerHTML = transactions.map(t => {
        const isPositive = t.points > 0;
        const icon = getTransactionIcon(t.type);
        const date = new Date(t.created_at).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="transaction-card">
                <div class="transaction-icon ${t.type}">
                    ${icon}
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">${t.description}</div>
                    <div class="transaction-subtitle">
                        ${t.store_name || ''} • ${date}
                    </div>
                </div>
                <div class="transaction-points ${isPositive ? 'positive' : 'negative'}">
                    ${isPositive ? '+' : ''}${t.points}
                </div>
            </div>
        `;
    }).join('');
}

function getTransactionIcon(type) {
    const icons = {
        purchase: '🛒',
        recycle: '♻️',
        redemption: '🎁'
    };
    return icons[type] || '💰';
}

// Update Stats
function updateStats() {
    const purchases = transactions.filter(t => t.type === 'purchase').length;
    const recycled = transactions.filter(t => t.type === 'recycle').length;
    const rewardsRedeemed = transactions.filter(t => t.type === 'redemption').length;
    
    document.getElementById('stat-purchases').textContent = purchases;
    document.getElementById('stat-recycled').textContent = recycled;
    document.getElementById('stat-rewards').textContent = rewardsRedeemed;
}

// Load Stores
async function loadStores() {
    try {
        const response = await fetch(`${API_URL}/api/stores`);
        stores = await response.json();
    } catch (error) {
        console.error('Error loading stores:', error);
    }
}

// Show Stores
function showStores() {
    const modal = document.getElementById('stores-modal');
    const storesList = document.getElementById('stores-list');
    
    if (stores.length === 0) {
        storesList.innerHTML = '<div class="empty-state"><p>Магазины не найдены</p></div>';
    } else {
        storesList.innerHTML = stores.map(store => `
            <div class="store-card">
                <div class="store-name">🏪 ${store.name}</div>
                <div class="store-address">📍 ${store.address}, ${store.city}</div>
                ${store.phone ? `<div class="store-address">📞 ${store.phone}</div>` : ''}
            </div>
        `).join('');
    }
    
    modal.classList.add('show');
}

// Load Promotions
async function loadPromotions() {
    try {
        const response = await fetch(`${API_URL}/api/promotions`);
        promotions = await response.json();
    } catch (error) {
        console.error('Error loading promotions:', error);
    }
}

// Show Promotions
function showPromotions() {
    const modal = document.getElementById('promotions-modal');
    const promotionsList = document.getElementById('promotions-list');
    
    if (promotions.length === 0) {
        promotionsList.innerHTML = '<div class="empty-state"><p>Нет активных акций</p></div>';
    } else {
        promotionsList.innerHTML = promotions.map(promo => `
            <div class="promotion-card">
                <div class="promotion-title">🔥 ${promo.title}</div>
                <div class="promotion-description">${promo.description || ''}</div>
                ${promo.multiplier > 1 ? `<span class="promotion-badge">×${promo.multiplier} баллов</span>` : ''}
                ${promo.bonus_points > 0 ? `<span class="promotion-badge">+${promo.bonus_points} бонус</span>` : ''}
            </div>
        `).join('');
    }
    
    modal.classList.add('show');
}

// Show QR Code
function showQRCode() {
    if (!currentUser) return;
    
    const modal = document.getElementById('qr-modal');
    const qrDisplay = document.getElementById('qr-code-display');
    const userId = document.getElementById('qr-user-id');
    
    // Generate QR code with user ID
    const qrData = `USER:${currentUser.telegram_id}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;
    
    qrDisplay.innerHTML = `<img src="${qrUrl}" alt="QR Code" />`;
    userId.textContent = `User ID: ${currentUser.telegram_id}`;
    
    modal.classList.add('show');
}

// Update Profile
async function updateProfile() {
    if (!currentUser) return;
    
    const phone = document.getElementById('phone').value;
    const email = document.getElementById('email').value;
    
    try {
        const response = await fetch(`${API_URL}/api/user/${currentUser.telegram_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, email })
        });
        
        if (!response.ok) throw new Error('Update failed');
        
        currentUser.phone = phone;
        currentUser.email = email;
        
        tg.showAlert('✅ Профиль обновлен');
        
    } catch (error) {
        console.error('Update error:', error);
        tg.showAlert('❌ Ошибка обновления профиля');
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            switchTab(tabName);
        });
    });
    
    // Filter chips
    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            const filter = chip.dataset.filter;
            renderRewards(filter);
        });
    });
    
    // Close modals on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });
}

// Switch Tab
function switchTab(tabName) {
    // Update tabs
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');
    
    // Haptic feedback
    tg.HapticFeedback.impactOccurred('light');
}

// Close Modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

// Show Error
function showError(message) {
    document.getElementById('loader').innerHTML = `
        <div style="text-align: center; padding: 20px;">
            <div style="font-size: 64px; margin-bottom: 16px;">❌</div>
            <p style="font-size: 18px; color: var(--danger-color);">${message}</p>
        </div>
    `;
}

// Haptic feedback on button clicks
document.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
        tg.HapticFeedback.impactOccurred('light');
    }
});
