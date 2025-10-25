#!/bin/bash

echo "🚀 Vape Loyalty - Установка и запуск"
echo "===================================="
echo ""

# Проверка Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен. Установите Node.js v16 или выше."
    exit 1
fi

echo "✅ Node.js установлен: $(node --version)"
echo ""

# Переход в папку backend
cd backend

# Установка зависимостей
echo "📦 Установка зависимостей..."
npm install

# Проверка .env файла
if [ ! -f .env ]; then
    echo "⚙️ Создание .env файла..."
    cp .env.example .env
    echo "⚠️ ВАЖНО: Отредактируйте файл backend/.env и укажите TELEGRAM_BOT_TOKEN"
    echo ""
fi

# Создание папки для БД
mkdir -p ../database

echo ""
echo "✅ Установка завершена!"
echo ""
echo "Следующие шаги:"
echo "1. Отредактируйте backend/.env и укажите TELEGRAM_BOT_TOKEN"
echo "2. Запустите: cd backend && npm start"
echo "3. Откройте приложение в Telegram"
echo ""
