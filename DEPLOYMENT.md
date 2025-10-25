# 🚀 Руководство по развёртыванию Vape Loyalty App

## Быстрый старт для разработки

### 1. Предварительные требования

- Node.js >= 16.x
- PostgreSQL >= 13.x
- Telegram Bot Token (получить от @BotFather)
- Домен с SSL сертификатом (для продакшн)

### 2. Пошаговая установка

```bash
# 1. Клонирование проекта
git clone <repository-url>
cd vape-loyalty-app

# 2. Установка зависимостей
npm install

# 3. Создание .env файла
cp .env.example .env

# 4. Редактирование .env
nano .env
# Заполните все необходимые параметры

# 5. Инициализация базы данных
npm run init-db

# 6. Запуск в режиме разработки
npm run dev
```

Приложение запустится на http://localhost:3000

### 3. Создание Telegram бота

1. Откройте [@BotFather](https://t.me/botfather)
2. Отправьте `/newbot`
3. Следуйте инструкциям (придумайте имя и username)
4. Скопируйте полученный токен в `.env` → `TELEGRAM_BOT_TOKEN`

### 4. Настройка Web App

1. Отправьте @BotFather команду `/newapp`
2. Выберите вашего бота
3. Укажите:
   - Title: "Vape Loyalty"
   - Description: "Программа лояльности"
   - Photo: загрузите иконку (512x512px)
   - Web App URL: `https://your-domain.com` (в разработке можно использовать ngrok)
   - Short name: `vape_loyalty`

### 5. Использование ngrok для тестирования

```bash
# Установка ngrok
npm install -g ngrok

# Запуск туннеля
ngrok http 3000

# Скопируйте HTTPS URL и используйте его как TELEGRAM_WEBAPP_URL
```

## Продакшн развёртывание

### Вариант 1: VPS (Ubuntu/Debian)

#### 1. Подготовка сервера

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Установка PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Установка Nginx
sudo apt install -y nginx

# Установка PM2
sudo npm install -g pm2
```

#### 2. Настройка PostgreSQL

```bash
# Вход в PostgreSQL
sudo -u postgres psql

# Создание пользователя и базы данных
CREATE USER vape_user WITH PASSWORD 'secure_password';
CREATE DATABASE vape_loyalty OWNER vape_user;
GRANT ALL PRIVILEGES ON DATABASE vape_loyalty TO vape_user;
\q
```

#### 3. Клонирование и настройка проекта

```bash
# Клонирование
cd /var/www
sudo git clone <repository-url> vape-loyalty
cd vape-loyalty
sudo npm install --production

# Настройка .env
sudo nano .env
# Заполните все параметры

# Инициализация БД
sudo npm run init-db
```

#### 4. Настройка SSL с Let's Encrypt

```bash
# Установка certbot
sudo apt install -y certbot python3-certbot-nginx

# Получение сертификата
sudo certbot --nginx -d your-domain.com

# Автообновление сертификатов
sudo certbot renew --dry-run
```

#### 5. Настройка Nginx

```bash
sudo nano /etc/nginx/sites-available/vape-loyalty
```

Добавьте:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Активация конфигурации
sudo ln -s /etc/nginx/sites-available/vape-loyalty /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 6. Запуск приложения с PM2

```bash
cd /var/www/vape-loyalty

# Запуск приложения
pm2 start server.js --name vape-loyalty

# Сохранение конфигурации
pm2 save

# Автозапуск при перезагрузке
pm2 startup systemd
# Выполните команду, которую выведет PM2

# Просмотр логов
pm2 logs vape-loyalty

# Мониторинг
pm2 monit
```

### Вариант 2: Docker

#### 1. Создание Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

#### 2. Создание docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: vape_loyalty
      POSTGRES_USER: vape_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - /etc/letsencrypt:/etc/letsencrypt
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

#### 3. Запуск с Docker

```bash
# Сборка и запуск
docker-compose up -d

# Просмотр логов
docker-compose logs -f

# Остановка
docker-compose down
```

### Вариант 3: Heroku

```bash
# Установка Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Вход в Heroku
heroku login

# Создание приложения
heroku create vape-loyalty-app

# Добавление PostgreSQL
heroku addons:create heroku-postgresql:mini

# Настройка переменных окружения
heroku config:set TELEGRAM_BOT_TOKEN=your_token
heroku config:set JWT_SECRET=your_secret
heroku config:set TELEGRAM_WEBAPP_URL=https://vape-loyalty-app.herokuapp.com

# Деплой
git push heroku main

# Инициализация БД
heroku run npm run init-db

# Просмотр логов
heroku logs --tail
```

## Настройка мониторинга

### 1. PM2 мониторинг

```bash
# Установка PM2 Plus (бесплатный план)
pm2 install pm2-server-monit

# Подключение к веб-панели
pm2 link <secret_key> <public_key>
```

### 2. Логирование

```bash
# Настройка ротации логов
pm2 install pm2-logrotate

# Просмотр логов
pm2 logs --lines 100
```

### 3. Бэкапы PostgreSQL

```bash
# Создание скрипта бэкапа
sudo nano /usr/local/bin/backup-db.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/postgres"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="vape_loyalty"

mkdir -p $BACKUP_DIR
pg_dump -U vape_user $DB_NAME | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Удаление старых бэкапов (старше 7 дней)
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +7 -delete
```

```bash
# Права на выполнение
sudo chmod +x /usr/local/bin/backup-db.sh

# Добавление в cron (ежедневно в 2:00)
sudo crontab -e
0 2 * * * /usr/local/bin/backup-db.sh
```

## Оптимизация производительности

### 1. Настройка PostgreSQL

```bash
sudo nano /etc/postgresql/*/main/postgresql.conf
```

```conf
# Увеличение производительности
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB
```

### 2. Кэширование с Redis (опционально)

```bash
# Установка Redis
sudo apt install -y redis-server

# Установка npm пакета
npm install redis

# Настройка в коде для кэширования частых запросов
```

## Безопасность

### 1. Настройка firewall

```bash
# UFW
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 2. Fail2Ban для защиты от брутфорса

```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 3. Регулярные обновления

```bash
# Настройка автообновлений
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## Тестирование

```bash
# Проверка API
curl https://your-domain.com/health

# Проверка статуса приложения
pm2 status

# Проверка базы данных
psql -U vape_user -d vape_loyalty -c "SELECT COUNT(*) FROM users;"

# Нагрузочное тестирование (опционально)
npm install -g artillery
artillery quick --count 10 -n 20 https://your-domain.com/api/rewards
```

## Troubleshooting

### Проблема: База данных не подключается

```bash
# Проверка статуса PostgreSQL
sudo systemctl status postgresql

# Проверка подключения
psql -U vape_user -d vape_loyalty

# Просмотр логов
sudo tail -f /var/log/postgresql/postgresql-*-main.log
```

### Проблема: Telegram Bot не отвечает

```bash
# Проверка токена
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getMe"

# Проверка webhook
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

### Проблема: 502 Bad Gateway

```bash
# Проверка работы приложения
pm2 status

# Проверка nginx
sudo nginx -t
sudo systemctl status nginx

# Просмотр логов nginx
sudo tail -f /var/log/nginx/error.log
```

## Контакты и поддержка

- Email: support@vape-loyalty.com
- Telegram: @vape_loyalty_support
- GitHub Issues: [ссылка на репозиторий]

---

**Удачного развёртывания! 🚀**
