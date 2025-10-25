const express = require('express');
const cors = require('cors');
const TelegramBot = require('node-telegram-bot-api');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// Telegram Bot
const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

// ===== UTILITY FUNCTIONS =====

const promisifyDb = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const promisifyDbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const generateQRCode = async (data) => {
  try {
    return await QRCode.toDataURL(JSON.stringify(data));
  } catch (err) {
    console.error('Ошибка генерации QR-кода:', err);
    return null;
  }
};

// ===== TELEGRAM BOT HANDLERS =====

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const telegramId = msg.from.id.toString();
  const username = msg.from.username || '';

  try {
    // Проверяем, существует ли пользователь
    const existingUser = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ?',
      [telegramId]
    );

    if (existingUser.length === 0) {
      // Создаем нового пользователя
      await promisifyDbRun(
        'INSERT INTO users (telegram_id, username, role) VALUES (?, ?, ?)',
        [telegramId, username, 'client']
      );
    }

    const keyboard = {
      inline_keyboard: [
        [{ text: '🚀 Открыть приложение', web_app: { url: process.env.TELEGRAM_WEBAPP_URL } }]
      ]
    };

    bot.sendMessage(
      chatId,
      `🎉 Добро пожаловать в программу лояльности Vape!\n\n` +
      `💰 Копите баллы за покупки и утилизацию\n` +
      `🎁 Обменивайте на призы и скидки\n` +
      `♻️ Помогайте экологии\n\n` +
      `Нажмите кнопку ниже, чтобы начать!`,
      { reply_markup: keyboard }
    );
  } catch (err) {
    console.error('Ошибка при регистрации:', err);
    bot.sendMessage(chatId, '❌ Произошла ошибка. Попробуйте позже.');
  }
});

bot.onText(/\/balance/, async (msg) => {
  const chatId = msg.chat.id;
  const telegramId = msg.from.id.toString();

  try {
    const user = await promisifyDb(
      'SELECT balance FROM users WHERE telegram_id = ?',
      [telegramId]
    );

    if (user.length > 0) {
      bot.sendMessage(chatId, `💰 Ваш баланс: ${user[0].balance} баллов`);
    } else {
      bot.sendMessage(chatId, '❌ Пользователь не найден. Используйте /start для регистрации.');
    }
  } catch (err) {
    console.error('Ошибка получения баланса:', err);
    bot.sendMessage(chatId, '❌ Ошибка получения данных.');
  }
});

// ===== API ENDPOINTS =====

// Получение информации о пользователе
app.get('/api/user/:telegramId', async (req, res) => {
  try {
    const user = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ?',
      [req.params.telegramId]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json(user[0]);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Обновление профиля пользователя
app.put('/api/user/:telegramId', async (req, res) => {
  const { phone, email } = req.body;
  
  try {
    await promisifyDbRun(
      'UPDATE users SET phone = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
      [phone, email, req.params.telegramId]
    );

    res.json({ success: true, message: 'Профиль обновлен' });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка обновления профиля' });
  }
});

// Получение истории транзакций
app.get('/api/transactions/:telegramId', async (req, res) => {
  try {
    const user = await promisifyDb(
      'SELECT id FROM users WHERE telegram_id = ?',
      [req.params.telegramId]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const transactions = await promisifyDb(
      `SELECT t.*, s.name as store_name 
       FROM transactions t 
       LEFT JOIN stores s ON t.store_id = s.id 
       WHERE t.user_id = ? 
       ORDER BY t.created_at DESC 
       LIMIT 50`,
      [user[0].id]
    );

    res.json(transactions);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения транзакций' });
  }
});

// Получение списка наград
app.get('/api/rewards', async (req, res) => {
  try {
    const rewards = await promisifyDb(
      'SELECT * FROM rewards WHERE available = 1 ORDER BY points_cost ASC'
    );

    res.json(rewards);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения наград' });
  }
});

// Обмен баллов на награду
app.post('/api/redeem', async (req, res) => {
  const { telegramId, rewardId } = req.body;

  try {
    const user = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ?',
      [telegramId]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const reward = await promisifyDb(
      'SELECT * FROM rewards WHERE id = ? AND available = 1',
      [rewardId]
    );

    if (reward.length === 0) {
      return res.status(404).json({ error: 'Награда не найдена' });
    }

    if (user[0].balance < reward[0].points_cost) {
      return res.status(400).json({ error: 'Недостаточно баллов' });
    }

    if (reward[0].stock === 0) {
      return res.status(400).json({ error: 'Награда закончилась' });
    }

    // Генерируем QR-код
    const qrData = {
      redemptionId: uuidv4(),
      userId: user[0].id,
      rewardId: reward[0].id,
      timestamp: Date.now()
    };

    const qrCode = await generateQRCode(qrData);

    // Создаем запись об обмене
    const redemption = await promisifyDbRun(
      'INSERT INTO reward_redemptions (user_id, reward_id, qr_code, status) VALUES (?, ?, ?, ?)',
      [user[0].id, reward[0].id, qrData.redemptionId, 'pending']
    );

    // Списываем баллы
    await promisifyDbRun(
      'UPDATE users SET balance = balance - ? WHERE id = ?',
      [reward[0].points_cost, user[0].id]
    );

    // Записываем транзакцию
    await promisifyDbRun(
      'INSERT INTO transactions (user_id, type, points, description) VALUES (?, ?, ?, ?)',
      [user[0].id, 'redemption', -reward[0].points_cost, `Обмен на: ${reward[0].title}`]
    );

    // Обновляем stock если не бесконечный
    if (reward[0].stock > 0) {
      await promisifyDbRun(
        'UPDATE rewards SET stock = stock - 1 WHERE id = ?',
        [reward[0].id]
      );
    }

    // Отправляем уведомление в Telegram
    bot.sendMessage(
      telegramId,
      `✅ Награда "${reward[0].title}" успешно получена!\n\n` +
      `Покажите QR-код на кассе для получения приза.\n` +
      `Списано баллов: ${reward[0].points_cost}\n` +
      `Ваш новый баланс: ${user[0].balance - reward[0].points_cost}`
    );

    res.json({
      success: true,
      qrCode: qrCode,
      redemptionId: qrData.redemptionId,
      newBalance: user[0].balance - reward[0].points_cost
    });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка обмена баллов' });
  }
});

// Начисление баллов за покупку (для кассиров)
app.post('/api/cashier/add-purchase', async (req, res) => {
  const { cashierTelegramId, userTelegramId, points, receiptCode, storeId } = req.body;

  try {
    // Проверка прав кассира
    const cashier = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ? AND role IN ("cashier", "admin")',
      [cashierTelegramId]
    );

    if (cashier.length === 0) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    const user = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ?',
      [userTelegramId]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    // Начисляем баллы
    await promisifyDbRun(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [points, user[0].id]
    );

    // Записываем транзакцию
    await promisifyDbRun(
      'INSERT INTO transactions (user_id, store_id, type, points, description, receipt_code) VALUES (?, ?, ?, ?, ?, ?)',
      [user[0].id, storeId, 'purchase', points, 'Покупка в магазине', receiptCode]
    );

    // Уведомление пользователю
    bot.sendMessage(
      userTelegramId,
      `✅ Начислено ${points} баллов за покупку!\n` +
      `Новый баланс: ${user[0].balance + points}`
    );

    res.json({ 
      success: true, 
      newBalance: user[0].balance + points,
      message: 'Баллы успешно начислены'
    });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка начисления баллов' });
  }
});

// Регистрация утилизации устройства
app.post('/api/cashier/add-recycle', async (req, res) => {
  const { cashierTelegramId, userTelegramId, deviceType, brand, points, storeId } = req.body;

  try {
    const cashier = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ? AND role IN ("cashier", "admin")',
      [cashierTelegramId]
    );

    if (cashier.length === 0) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    const user = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ?',
      [userTelegramId]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    // Записываем устройство
    await promisifyDbRun(
      'INSERT INTO recycled_devices (user_id, store_id, device_type, brand, points_earned) VALUES (?, ?, ?, ?, ?)',
      [user[0].id, storeId, deviceType, brand, points]
    );

    // Начисляем баллы
    await promisifyDbRun(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [points, user[0].id]
    );

    // Записываем транзакцию
    await promisifyDbRun(
      'INSERT INTO transactions (user_id, store_id, type, points, description) VALUES (?, ?, ?, ?, ?)',
      [user[0].id, storeId, 'recycle', points, `Утилизация: ${deviceType} ${brand}`]
    );

    // Уведомление пользователю
    bot.sendMessage(
      userTelegramId,
      `♻️ Спасибо за утилизацию!\n\n` +
      `Устройство: ${deviceType} ${brand}\n` +
      `Начислено: ${points} баллов\n` +
      `Новый баланс: ${user[0].balance + points}`
    );

    res.json({ 
      success: true, 
      newBalance: user[0].balance + points,
      message: 'Утилизация зарегистрирована'
    });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка регистрации утилизации' });
  }
});

// Подтверждение получения награды (для кассиров)
app.post('/api/cashier/confirm-redemption', async (req, res) => {
  const { cashierTelegramId, redemptionId, storeId } = req.body;

  try {
    const cashier = await promisifyDb(
      'SELECT * FROM users WHERE telegram_id = ? AND role IN ("cashier", "admin")',
      [cashierTelegramId]
    );

    if (cashier.length === 0) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    const redemption = await promisifyDb(
      'SELECT * FROM reward_redemptions WHERE qr_code = ? AND status = "pending"',
      [redemptionId]
    );

    if (redemption.length === 0) {
      return res.status(404).json({ error: 'Награда не найдена или уже получена' });
    }

    await promisifyDbRun(
      'UPDATE reward_redemptions SET status = ?, store_id = ?, redeemed_at = CURRENT_TIMESTAMP WHERE qr_code = ?',
      ['redeemed', storeId, redemptionId]
    );

    res.json({ success: true, message: 'Награда выдана' });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка подтверждения' });
  }
});

// Статистика для магазина
app.get('/api/store/:storeId/stats', async (req, res) => {
  try {
    const stats = await promisifyDb(
      `SELECT 
        COUNT(DISTINCT t.user_id) as total_customers,
        COUNT(DISTINCT CASE WHEN t.type = 'recycle' THEN t.id END) as devices_recycled,
        SUM(CASE WHEN t.type = 'purchase' THEN t.points ELSE 0 END) as total_points_given
       FROM transactions t
       WHERE t.store_id = ? AND DATE(t.created_at) >= DATE('now', '-30 days')`,
      [req.params.storeId]
    );

    res.json(stats[0] || { total_customers: 0, devices_recycled: 0, total_points_given: 0 });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения статистики' });
  }
});

// Общая статистика для админа
app.get('/api/admin/stats', async (req, res) => {
  try {
    const totalUsers = await promisifyDb('SELECT COUNT(*) as count FROM users WHERE role = "client"');
    const totalDevices = await promisifyDb('SELECT COUNT(*) as count FROM recycled_devices');
    const totalPoints = await promisifyDb('SELECT SUM(balance) as total FROM users WHERE role = "client"');
    const recentTransactions = await promisifyDb(
      `SELECT t.*, u.username, s.name as store_name 
       FROM transactions t
       LEFT JOIN users u ON t.user_id = u.id
       LEFT JOIN stores s ON t.store_id = s.id
       ORDER BY t.created_at DESC
       LIMIT 20`
    );

    res.json({
      totalUsers: totalUsers[0].count,
      totalDevices: totalDevices[0].count,
      totalPoints: totalPoints[0].total || 0,
      recentTransactions
    });
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения статистики' });
  }
});

// Получение списка магазинов
app.get('/api/stores', async (req, res) => {
  try {
    const stores = await promisifyDb('SELECT * FROM stores ORDER BY city, name');
    res.json(stores);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения списка магазинов' });
  }
});

// Получение активных акций
app.get('/api/promotions', async (req, res) => {
  try {
    const promotions = await promisifyDb(
      `SELECT * FROM promotions 
       WHERE active = 1 
       AND (start_date IS NULL OR start_date <= CURRENT_TIMESTAMP)
       AND (end_date IS NULL OR end_date >= CURRENT_TIMESTAMP)
       ORDER BY created_at DESC`
    );
    res.json(promotions);
  } catch (err) {
    console.error('Ошибка:', err);
    res.status(500).json({ error: 'Ошибка получения акций' });
  }
});

// ===== START SERVER =====

app.listen(PORT, () => {
  console.log(`✅ Сервер запущен на порту ${PORT}`);
  console.log(`🤖 Telegram бот активен`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Остановка сервера...');
  bot.stopPolling();
  db.close();
  process.exit(0);
});
