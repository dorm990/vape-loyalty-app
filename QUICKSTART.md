# 🚀 Быстрый старт Vape Loyalty App

## ⚡ За 5 минут до запуска

### 1️⃣ Установка (1 минута)
```bash
cd vape-loyalty-app/backend
npm install
```

### 2️⃣ Создание Telegram бота (2 минуты)
1. Откройте [@BotFather](https://t.me/BotFather)
2. Отправьте: `/newbot`
3. Назовите бота: `Vape Loyalty`
4. Username: `YourVapeLoyaltyBot`
5. Скопируйте токен

### 3️⃣ Настройка (1 минута)
```bash
cd backend
cp .env.example .env
nano .env  # Вставьте токен бота
```

### 4️⃣ Запуск (1 минута)
```bash
npm start
```

✅ **Готово!** Откройте бота в Telegram и нажмите `/start`

---

## 📱 Структура проекта

```
vape-loyalty-app/
├── backend/              # Серверная часть
│   ├── server.js        # Основной сервер
│   ├── database.js      # База данных
│   └── package.json     # Зависимости
├── frontend/            # Клиентская часть
│   ├── index.html       # Главная страница
│   ├── cashier.html     # Панель кассира
│   ├── app.js           # Логика клиента
│   ├── cashier.js       # Логика кассира
│   └── styles.css       # Стили
├── database/            # База данных SQLite
└── README.md            # Документация
```

---

## 🎯 Основные функции

### Для клиентов:
- 💰 Накопление баллов за покупки
- ♻️ Баллы за утилизацию вейпов
- 🎁 Обмен на призы и скидки
- 📊 История транзакций
- 📱 Личный QR-код

### Для кассиров:
- ✅ Начисление баллов
- ♻️ Регистрация утилизации
- 🎁 Выдача наград
- 📈 Статистика

### Для админов:
- 📊 Общая статистика
- 🎁 Управление наградами
- 📍 География клиентов

---

## 🔑 Важные команды

### Запуск
```bash
npm start              # Продакшн
npm run dev           # Разработка
```

### База данных
```bash
sqlite3 database/vape_loyalty.db
UPDATE users SET role = 'admin' WHERE telegram_id = 'YOUR_ID';
```

### Логи (с PM2)
```bash
pm2 logs vape-loyalty
pm2 restart vape-loyalty
```

---

## 🆘 Частые проблемы

**Q: Бот не отвечает**
```bash
# Проверьте токен в .env
# Убедитесь что процесс запущен
pm2 status
```

**Q: База не создается**
```bash
cd backend
node database.js
```

**Q: Web App не открывается**
- Проверьте URL в @BotFather
- Должен быть HTTPS (для продакшена)

---

## 📖 Полная документация

- `README.md` - Общее описание
- `DEPLOYMENT.md` - Подробное развертывание
- Комментарии в коде

---

## 🎨 Кастомизация

### Цвета
`frontend/styles.css` → `:root { --primary-color: #6366f1; }`

### Баллы
`frontend/cashier.js` → расчет баллов за покупку

### Награды
SQLite → таблица `rewards`

---

## 📞 Техническая поддержка

- Логи: `pm2 logs vape-loyalty`
- База: `sqlite3 database/vape_loyalty.db`
- Конфиг: `backend/.env`

---

## ✅ Чеклист перед запуском

- [ ] Node.js 16+ установлен
- [ ] Зависимости установлены (`npm install`)
- [ ] Telegram бот создан
- [ ] Токен в `.env` файле
- [ ] База данных инициализирована
- [ ] Сервер запущен (`npm start`)
- [ ] Бот отвечает на `/start`
- [ ] Web App открывается

---

🎉 **Удачного запуска!**

Если что-то не работает - проверьте логи и конфигурацию.
