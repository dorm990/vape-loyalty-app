const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/vape_loyalty.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Ошибка подключения к БД:', err);
  } else {
    console.log('Подключено к SQLite базе данных');
  }
});

// Создание таблиц
const initDatabase = () => {
  db.serialize(() => {
    // Таблица пользователей
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id TEXT UNIQUE NOT NULL,
        username TEXT,
        phone TEXT,
        email TEXT,
        role TEXT DEFAULT 'client',
        balance INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Таблица магазинов
    db.run(`
      CREATE TABLE IF NOT EXISTS stores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        address TEXT,
        city TEXT,
        phone TEXT,
        manager_telegram_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Таблица транзакций
    db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        store_id INTEGER,
        type TEXT NOT NULL,
        points INTEGER NOT NULL,
        description TEXT,
        receipt_code TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);

    // Таблица сданных устройств
    db.run(`
      CREATE TABLE IF NOT EXISTS recycled_devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        store_id INTEGER NOT NULL,
        device_type TEXT,
        brand TEXT,
        points_earned INTEGER,
        photo_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);

    // Таблица наград
    db.run(`
      CREATE TABLE IF NOT EXISTS rewards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        points_cost INTEGER NOT NULL,
        image_url TEXT,
        category TEXT,
        available BOOLEAN DEFAULT 1,
        stock INTEGER DEFAULT -1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Таблица обмена наград
    db.run(`
      CREATE TABLE IF NOT EXISTS reward_redemptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        reward_id INTEGER NOT NULL,
        store_id INTEGER,
        qr_code TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        redeemed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (reward_id) REFERENCES rewards(id),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      )
    `);

    // Таблица акций
    db.run(`
      CREATE TABLE IF NOT EXISTS promotions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        multiplier REAL DEFAULT 1.0,
        bonus_points INTEGER DEFAULT 0,
        start_date DATETIME,
        end_date DATETIME,
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Добавление тестовых данных
    db.run(`
      INSERT OR IGNORE INTO rewards (id, title, description, points_cost, category, stock)
      VALUES 
        (1, 'Скидка 10%', 'Скидка 10% на следующую покупку', 100, 'discount', -1),
        (2, 'Бесплатная жидкость', 'Одна бутылка жидкости на выбор', 200, 'product', 50),
        (3, 'Фирменная футболка', 'Футболка с логотипом бренда', 500, 'merch', 30),
        (4, 'Premium набор', 'Набор премиум жидкостей', 1000, 'product', 10),
        (5, 'Скидка 25%', 'Скидка 25% на следующую покупку', 300, 'discount', -1)
    `);

    db.run(`
      INSERT OR IGNORE INTO stores (id, name, address, city, phone)
      VALUES 
        (1, 'Vape Shop Central', 'ул. Ленина, 45', 'Москва', '+7 (495) 123-45-67'),
        (2, 'Cloud Store', 'пр. Невский, 78', 'Санкт-Петербург', '+7 (812) 987-65-43'),
        (3, 'Smoke Point', 'ул. Кирова, 12', 'Казань', '+7 (843) 555-12-34')
    `);

    console.log('База данных инициализирована успешно');
  });
};

initDatabase();

module.exports = db;
