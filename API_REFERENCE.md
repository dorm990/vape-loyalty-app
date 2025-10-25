# 🔌 API Reference - Vape Loyalty App

## 📋 Содержание
- [Авторизация](#авторизация)
- [Клиентские API](#клиентские-api)
- [API для кассиров](#api-для-кассиров)
- [API для админов](#api-для-админов)
- [Коды ошибок](#коды-ошибок)

---

## 🔐 Авторизация

Все запросы используют Telegram ID для идентификации пользователя.

```javascript
// Получение Telegram ID в Web App
const tg = window.Telegram.WebApp;
const telegramId = tg.initDataUnsafe.user.id;
```

---

## 👤 Клиентские API

### 1. Получить данные пользователя

**Endpoint:** `GET /api/user/:telegramId`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/user/123456789
```

**Ответ (200 OK):**
```json
{
  "id": 1,
  "telegram_id": "123456789",
  "username": "john_doe",
  "phone": "+79991234567",
  "email": "john@example.com",
  "role": "client",
  "balance": 500,
  "created_at": "2024-01-15T10:30:00.000Z",
  "updated_at": "2024-01-20T15:45:00.000Z"
}
```

**Ошибка (404 Not Found):**
```json
{
  "error": "Пользователь не найден"
}
```

---

### 2. Обновить профиль пользователя

**Endpoint:** `PUT /api/user/:telegramId`

**Body:**
```json
{
  "phone": "+79991234567",
  "email": "newemail@example.com"
}
```

**Пример запроса:**
```javascript
fetch('https://your-domain.com/api/user/123456789', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    phone: '+79991234567',
    email: 'newemail@example.com'
  })
});
```

**Ответ (200 OK):**
```json
{
  "success": true,
  "message": "Профиль обновлен"
}
```

---

### 3. Получить историю транзакций

**Endpoint:** `GET /api/transactions/:telegramId`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/transactions/123456789
```

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "store_id": 1,
    "type": "purchase",
    "points": 100,
    "description": "Покупка в магазине",
    "receipt_code": "ABC123",
    "created_at": "2024-01-20T12:00:00.000Z",
    "store_name": "Vape Shop Central"
  },
  {
    "id": 2,
    "user_id": 1,
    "store_id": 1,
    "type": "recycle",
    "points": 50,
    "description": "Утилизация: Одноразовый вейп Elf Bar",
    "created_at": "2024-01-19T14:30:00.000Z",
    "store_name": "Vape Shop Central"
  }
]
```

---

### 4. Получить каталог наград

**Endpoint:** `GET /api/rewards`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/rewards
```

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "title": "Скидка 10%",
    "description": "Скидка 10% на следующую покупку",
    "points_cost": 100,
    "image_url": null,
    "category": "discount",
    "available": 1,
    "stock": -1,
    "created_at": "2024-01-10T00:00:00.000Z"
  },
  {
    "id": 2,
    "title": "Бесплатная жидкость",
    "description": "Одна бутылка жидкости на выбор",
    "points_cost": 200,
    "category": "product",
    "available": 1,
    "stock": 50,
    "created_at": "2024-01-10T00:00:00.000Z"
  }
]
```

**Примечание:** `stock: -1` означает неограниченное количество

---

### 5. Обменять баллы на награду

**Endpoint:** `POST /api/redeem`

**Body:**
```json
{
  "telegramId": "123456789",
  "rewardId": 1
}
```

**Пример запроса:**
```javascript
fetch('https://your-domain.com/api/redeem', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    telegramId: '123456789',
    rewardId: 1
  })
});
```

**Ответ (200 OK):**
```json
{
  "success": true,
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANS...",
  "redemptionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "newBalance": 400
}
```

**Ошибки:**
```json
// Недостаточно баллов (400)
{
  "error": "Недостаточно баллов"
}

// Награда не найдена (404)
{
  "error": "Награда не найдена"
}

// Награда закончилась (400)
{
  "error": "Награда закончилась"
}
```

---

### 6. Получить список магазинов

**Endpoint:** `GET /api/stores`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/stores
```

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Vape Shop Central",
    "address": "ул. Ленина, 45",
    "city": "Москва",
    "phone": "+7 (495) 123-45-67",
    "manager_telegram_id": null,
    "created_at": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": 2,
    "name": "Cloud Store",
    "address": "пр. Невский, 78",
    "city": "Санкт-Петербург",
    "phone": "+7 (812) 987-65-43",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### 7. Получить активные акции

**Endpoint:** `GET /api/promotions`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/promotions
```

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "title": "Двойные баллы",
    "description": "Получите x2 баллов за каждую покупку",
    "multiplier": 2.0,
    "bonus_points": 0,
    "start_date": "2024-01-20T00:00:00.000Z",
    "end_date": "2024-01-31T23:59:59.000Z",
    "active": 1,
    "created_at": "2024-01-15T00:00:00.000Z"
  }
]
```

---

## 💼 API для кассиров

### 1. Начислить баллы за покупку

**Endpoint:** `POST /api/cashier/add-purchase`

**Права доступа:** `cashier` или `admin`

**Body:**
```json
{
  "cashierTelegramId": "987654321",
  "userTelegramId": "123456789",
  "points": 100,
  "receiptCode": "ABC123",
  "storeId": 1
}
```

**Пример запроса:**
```javascript
fetch('https://your-domain.com/api/cashier/add-purchase', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    cashierTelegramId: '987654321',
    userTelegramId: '123456789',
    points: 100,
    receiptCode: 'ABC123',
    storeId: 1
  })
});
```

**Ответ (200 OK):**
```json
{
  "success": true,
  "newBalance": 600,
  "message": "Баллы успешно начислены"
}
```

**Ошибки:**
```json
// Недостаточно прав (403)
{
  "error": "Недостаточно прав"
}

// Пользователь не найден (404)
{
  "error": "Пользователь не найден"
}
```

---

### 2. Зарегистрировать утилизацию

**Endpoint:** `POST /api/cashier/add-recycle`

**Права доступа:** `cashier` или `admin`

**Body:**
```json
{
  "cashierTelegramId": "987654321",
  "userTelegramId": "123456789",
  "deviceType": "Одноразовый вейп",
  "brand": "Elf Bar",
  "points": 50,
  "storeId": 1
}
```

**Пример запроса:**
```javascript
fetch('https://your-domain.com/api/cashier/add-recycle', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    cashierTelegramId: '987654321',
    userTelegramId: '123456789',
    deviceType: 'Одноразовый вейп',
    brand: 'Elf Bar',
    points: 50,
    storeId: 1
  })
});
```

**Ответ (200 OK):**
```json
{
  "success": true,
  "newBalance": 650,
  "message": "Утилизация зарегистрирована"
}
```

---

### 3. Подтвердить выдачу награды

**Endpoint:** `POST /api/cashier/confirm-redemption`

**Права доступа:** `cashier` или `admin`

**Body:**
```json
{
  "cashierTelegramId": "987654321",
  "redemptionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "storeId": 1
}
```

**Пример запроса:**
```javascript
fetch('https://your-domain.com/api/cashier/confirm-redemption', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    cashierTelegramId: '987654321',
    redemptionId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    storeId: 1
  })
});
```

**Ответ (200 OK):**
```json
{
  "success": true,
  "message": "Награда выдана"
}
```

**Ошибки:**
```json
// Награда не найдена или уже выдана (404)
{
  "error": "Награда не найдена или уже получена"
}
```

---

### 4. Получить статистику магазина

**Endpoint:** `GET /api/store/:storeId/stats`

**Права доступа:** `cashier` или `admin`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/store/1/stats
```

**Ответ (200 OK):**
```json
{
  "total_customers": 45,
  "devices_recycled": 12,
  "total_points_given": 5400
}
```

**Примечание:** Статистика за последние 30 дней

---

## 📊 API для админов

### 1. Получить общую статистику

**Endpoint:** `GET /api/admin/stats`

**Права доступа:** `admin`

**Пример запроса:**
```bash
curl -X GET https://your-domain.com/api/admin/stats
```

**Ответ (200 OK):**
```json
{
  "totalUsers": 150,
  "totalDevices": 45,
  "totalPoints": 75000,
  "recentTransactions": [
    {
      "id": 10,
      "user_id": 5,
      "username": "john_doe",
      "store_id": 1,
      "store_name": "Vape Shop Central",
      "type": "purchase",
      "points": 200,
      "description": "Покупка в магазине",
      "created_at": "2024-01-20T16:30:00.000Z"
    }
  ]
}
```

---

## ❌ Коды ошибок

| Код | Описание |
|-----|----------|
| 200 | Успешный запрос |
| 400 | Неверные данные запроса |
| 403 | Недостаточно прав доступа |
| 404 | Ресурс не найден |
| 500 | Внутренняя ошибка сервера |

### Формат ошибки
```json
{
  "error": "Описание ошибки"
}
```

---

## 🧪 Примеры использования

### JavaScript (Frontend)
```javascript
// Получение данных пользователя
async function getUserData(telegramId) {
  try {
    const response = await fetch(`/api/user/${telegramId}`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error:', error);
  }
}

// Обмен баллов
async function redeemReward(telegramId, rewardId) {
  try {
    const response = await fetch('/api/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telegramId, rewardId })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}
```

### cURL
```bash
# Получить пользователя
curl -X GET https://your-domain.com/api/user/123456789

# Обновить профиль
curl -X PUT https://your-domain.com/api/user/123456789 \
  -H "Content-Type: application/json" \
  -d '{"phone":"+79991234567","email":"user@example.com"}'

# Обменять баллы
curl -X POST https://your-domain.com/api/redeem \
  -H "Content-Type: application/json" \
  -d '{"telegramId":"123456789","rewardId":1}'

# Начислить баллы (кассир)
curl -X POST https://your-domain.com/api/cashier/add-purchase \
  -H "Content-Type: application/json" \
  -d '{
    "cashierTelegramId":"987654321",
    "userTelegramId":"123456789",
    "points":100,
    "receiptCode":"ABC123",
    "storeId":1
  }'
```

### Python
```python
import requests

API_URL = "https://your-domain.com"

# Получить пользователя
def get_user(telegram_id):
    response = requests.get(f"{API_URL}/api/user/{telegram_id}")
    return response.json()

# Обменять баллы
def redeem_reward(telegram_id, reward_id):
    data = {
        "telegramId": telegram_id,
        "rewardId": reward_id
    }
    response = requests.post(f"{API_URL}/api/redeem", json=data)
    return response.json()

# Начислить баллы
def add_purchase(cashier_id, user_id, points, store_id):
    data = {
        "cashierTelegramId": cashier_id,
        "userTelegramId": user_id,
        "points": points,
        "storeId": store_id
    }
    response = requests.post(f"{API_URL}/api/cashier/add-purchase", json=data)
    return response.json()
```

---

## 🔄 Rate Limiting

В текущей версии ограничений нет, но рекомендуется:
- Не более 100 запросов в минуту на пользователя
- Использовать кеширование на клиенте
- Группировать запросы где возможно

---

## 📝 Changelog API

### v1.0.0 (Current)
- Базовые endpoints для клиентов
- API для кассиров
- API для администраторов
- Уведомления через Telegram Bot

### v1.1.0 (Planned)
- Пагинация для транзакций
- Фильтры для наград
- Экспорт статистики в CSV/Excel
- Webhook для уведомлений

---

✅ **API полностью документирован и готов к использованию!**
