const tg = window.Telegram.WebApp;
tg.expand();

const API_URL = window.location.origin;
let currentCashier = null;
let currentStore = null;
let scannedCustomerId = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    const telegramUser = tg.initDataUnsafe.user;
    
    if (!telegramUser) {
        tg.showAlert('Ошибка инициализации');
        return;
    }
    
    await loadCashierData(telegramUser.id);
    await loadStoreStats();
    
    // Auto-calculate points from purchase amount
    document.getElementById('purchase-amount')?.addEventListener('input', (e) => {
        const amount = parseFloat(e.target.value) || 0;
        const points = Math.floor(amount); // 1₽ = 1 балл
        document.getElementById('purchase-points').value = points;
    });
});

// Load Cashier Data
async function loadCashierData(telegramId) {
    try {
        const response = await fetch(`${API_URL}/api/user/${telegramId}`);
        if (!response.ok) throw new Error('User not found');
        
        currentCashier = await response.json();
        
        if (currentCashier.role !== 'cashier' && currentCashier.role !== 'admin') {
            tg.showAlert('У вас нет прав доступа к этой панели');
            tg.close();
            return;
        }
        
        // Load store info (using first store as default)
        const storesResponse = await fetch(`${API_URL}/api/stores`);
        const stores = await storesResponse.json();
        if (stores.length > 0) {
            currentStore = stores[0];
            document.getElementById('store-name').textContent = currentStore.name;
        }
        
    } catch (error) {
        console.error('Error loading cashier:', error);
        tg.showAlert('Ошибка загрузки данных');
    }
}

// Load Store Stats
async function loadStoreStats() {
    if (!currentStore) return;
    
    try {
        const response = await fetch(`${API_URL}/api/store/${currentStore.id}/stats`);
        const stats = await response.json();
        
        document.getElementById('stat-customers').textContent = stats.total_customers || 0;
        document.getElementById('stat-devices').textContent = stats.devices_recycled || 0;
        document.getElementById('stat-points').textContent = (stats.total_points_given || 0).toLocaleString();
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Scan User QR
function scanUserQR() {
    tg.showPopup({
        title: 'Сканирование QR',
        message: 'Используйте камеру телефона для сканирования QR-кода клиента',
        buttons: [
            { id: 'manual', type: 'default', text: 'Ввести вручную' },
            { id: 'cancel', type: 'cancel' }
        ]
    }, (buttonId) => {
        if (buttonId === 'manual') {
            const customerId = prompt('Введите Telegram ID клиента:');
            if (customerId) {
                scannedCustomerId = customerId;
                document.getElementById('customer-id').value = customerId;
                tg.showAlert(`✅ ID клиента: ${customerId}`);
            }
        }
    });
}

// Show Add Purchase Modal
function showAddPurchase() {
    const customerId = document.getElementById('customer-id').value;
    
    if (!customerId) {
        tg.showAlert('Введите или отсканируйте ID клиента');
        return;
    }
    
    scannedCustomerId = customerId;
    document.getElementById('purchase-modal').classList.add('show');
}

// Add Purchase
async function addPurchase() {
    const customerId = scannedCustomerId || document.getElementById('customer-id').value;
    const points = parseInt(document.getElementById('purchase-points').value);
    const receiptCode = document.getElementById('receipt-code').value;
    
    if (!customerId || !points) {
        tg.showAlert('Заполните все обязательные поля');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/cashier/add-purchase`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cashierTelegramId: currentCashier.telegram_id,
                userTelegramId: customerId,
                points: points,
                receiptCode: receiptCode,
                storeId: currentStore.id
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }
        
        const result = await response.json();
        
        tg.showAlert(`✅ Начислено ${points} баллов!\nНовый баланс клиента: ${result.newBalance}`);
        
        closeModal('purchase-modal');
        clearForm();
        await loadStoreStats();
        
    } catch (error) {
        console.error('Error:', error);
        tg.showAlert(`Ошибка: ${error.message}`);
    }
}

// Show Add Recycle Modal
function showAddRecycle() {
    const customerId = document.getElementById('customer-id').value;
    
    if (!customerId) {
        tg.showAlert('Введите или отсканируйте ID клиента');
        return;
    }
    
    scannedCustomerId = customerId;
    document.getElementById('recycle-modal').classList.add('show');
}

// Add Recycle
async function addRecycle() {
    const customerId = scannedCustomerId || document.getElementById('customer-id').value;
    const deviceType = document.getElementById('device-type').value;
    const brand = document.getElementById('device-brand').value;
    const points = parseInt(document.getElementById('recycle-points').value);
    
    if (!customerId || !deviceType || !brand || !points) {
        tg.showAlert('Заполните все поля');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/cashier/add-recycle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cashierTelegramId: currentCashier.telegram_id,
                userTelegramId: customerId,
                deviceType: deviceType,
                brand: brand,
                points: points,
                storeId: currentStore.id
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }
        
        const result = await response.json();
        
        tg.showAlert(`✅ Утилизация зарегистрирована!\nНачислено ${points} баллов\nНовый баланс: ${result.newBalance}`);
        
        closeModal('recycle-modal');
        clearForm();
        await loadStoreStats();
        
    } catch (error) {
        console.error('Error:', error);
        tg.showAlert(`Ошибка: ${error.message}`);
    }
}

// Show Confirm Redemption Modal
function showConfirmRedemption() {
    document.getElementById('redemption-modal').classList.add('show');
}

// Confirm Redemption
async function confirmRedemption() {
    const redemptionId = document.getElementById('redemption-id').value;
    
    if (!redemptionId) {
        tg.showAlert('Введите ID награды с QR-кода');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/cashier/confirm-redemption`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cashierTelegramId: currentCashier.telegram_id,
                redemptionId: redemptionId,
                storeId: currentStore.id
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }
        
        tg.showAlert('✅ Награда выдана клиенту');
        
        closeModal('redemption-modal');
        clearForm();
        
    } catch (error) {
        console.error('Error:', error);
        tg.showAlert(`Ошибка: ${error.message}`);
    }
}

// Close Modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

// Clear Form
function clearForm() {
    document.getElementById('customer-id').value = '';
    scannedCustomerId = null;
    
    const inputs = document.querySelectorAll('input[type="text"], input[type="number"]');
    inputs.forEach(input => {
        if (input.id !== 'recycle-points') {
            input.value = '';
        }
    });
}

// Haptic feedback
document.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
        tg.HapticFeedback.impactOccurred('light');
    }
});
