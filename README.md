# Tickets Microservices

NestJS microservices демо-проєкт з використанням gRPC, Kafka, PostgreSQL, Redis, GraphQL та CQRS.

## Архітектура

Проєкт складається з трьох мікросервісів:

1. **Auth Service** (HTTP + gRPC + PostgreSQL + Redis)
   - Реєстрація та логін користувачів (HTTP API на порту 5001)
   - Валідація токенів через gRPC (порт 5002) або HTTP
   - Зберігання сесій в Redis

2. **Tickets Service** (GraphQL + CQRS + PostgreSQL + Redis)
   - Управління подіями та квитками
   - GraphQL API для запитів та мутацій
   - CQRS для обробки команд та запитів
   - Публікація подій у Kafka
   - Redis кешування для запитів квитків

3. **Notifications Service** (Kafka consumer + Redis)
   - Слухає події бронювання квитків
   - Отримує email користувача з Auth Service або Redis
   - Виводить повідомлення в консоль


## Запуск проєкту

### 1. Запуск інфраструктури (PostgreSQL, Redis, Kafka)

```bash
docker-compose up -d
```

Це запустить:
- PostgreSQL на порту 5432
- Redis на порту 6379
- Zookeeper на порту 2181
- Kafka на порту 9092

### 2. Встановлення залежностей

```bash
npm install
```

### 3. Запуск міграцій

```bash
npm run migration:run
```

Або використайте TypeORM CLI напряму:

```bash
npx typeorm-ts-node-commonjs migration:run -d ormconfig.ts
```

**Примітка:** Переконайтеся, що PostgreSQL запущений перед виконанням міграцій.

### 4. Запуск сервісів

Відкрийте три окремі термінали:

**Термінал 1 - Auth Service:**
```bash
npm run start:dev:auth
```

**Термінал 2 - Tickets Service:**
```bash
npm run start:dev:tickets
```

**Термінал 3 - Notifications Service:**
```bash
npm run start:dev:notifications
```

## Доступ через браузер

### Auth Service (HTTP API)
**URL:** http://localhost:5001/auth

**Endpoints:**
- `POST /auth/register` - Реєстрація користувача
- `POST /auth/login` - Логін користувача  
- `GET /auth/validate/:token` - Валідація токена
- `GET /auth/user/:userId` - Отримати користувача за ID

**Приклад реєстрації (через браузер або curl):**
```bash
curl -X POST http://localhost:5001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

**Приклад логіну:**
```bash
curl -X POST http://localhost:5001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

**Приклад валідації токена (GET запит - можна відкрити в браузері):**
```
http://localhost:5001/auth/validate/YOUR_TOKEN_HERE
```

### Tickets Service (GraphQL)
**URL:** http://localhost:3000/graphql

GraphQL Playground для тестування запитів та мутацій.

### Notifications Service
Notifications Service працює як Kafka consumer і не має HTTP інтерфейсу. 
Перегляньте логи в терміналі, де запущений сервіс, щоб побачити повідомлення про відправлені email.

## Тестування

### 1. Реєстрація користувача через HTTP (браузер)

Відкрийте в браузері: http://localhost:5001/auth/register

Або використайте curl:
```bash
curl -X POST http://localhost:5001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### 2. Логін користувача через HTTP

```bash
curl -X POST http://localhost:5001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

Збережіть отриманий токен для подальших запитів.

### Альтернатива: gRPC (для міжсервісної комунікації)

Використайте будь-який gRPC клієнт (наприклад, `grpcurl`):

```bash
grpcurl -plaintext -d '{"email": "user@example.com", "password": "password123"}' \
  localhost:5002 auth.AuthService/Register
```

### 3. Створення події та квитків (через SQL)

Підключіться до PostgreSQL:

```bash
docker exec -it tickets-postgres psql -U postgres -d tickets_db
```

Виконайте:

```sql
-- Створення події
INSERT INTO events (id, name, date) VALUES 
  ('550e8400-e29b-41d4-a716-446655440000', 'Concert', '2024-12-31 20:00:00');

-- Створення квитків
INSERT INTO tickets (id, "eventId", seat, status) VALUES
  ('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 1, 'available'),
  ('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 2, 'available'),
  ('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', 3, 'available');
```

### 4. GraphQL запити

Відкрийте GraphQL Playground: http://localhost:3000/graphql

**Отримати квитки для події:**
```graphql
query {
  tickets(eventId: "550e8400-e29b-41d4-a716-446655440000") {
    id
    seat
    status
    userId
  }
}
```

**Забронювати квиток:**
```graphql
mutation {
  reserveTicket(
    eventId: "550e8400-e29b-41d4-a716-446655440000"
    seat: 1
    userId: "YOUR_USER_ID_FROM_REGISTRATION"
  ) {
    id
    seat
    status
    userId
  }
}
```

Після бронювання квитка, Notifications Service виведе в консоль повідомлення:
```
Email sent to user user@example.com for ticket <ticket-id>
```

## Валідація та обробка помилок

Всі сервіси мають вбудовану валідацію:

### Auth Service
- Валідація формату email
- Валідація пароля (мінімум 6 символів)
- Валідація UUID для userId
- Детальні повідомлення про помилки (ConflictException, BadRequestException, UnauthorizedException)

### Tickets Service
- Валідація UUID для eventId та userId
- Валідація номера місця (позитивне ціле число)
- Перевірка наявності події та квитка
- Перевірка доступності квитка перед бронюванням
- Детальні повідомлення про помилки (NotFoundException, ConflictException, BadRequestException)

## Юніт тести

Проєкт містить юніт тести для основних сервісів:

**Запуск тестів:**
```bash
npm test
```

**Запуск тестів з покриттям:**
```bash
npm run test:cov
```

**Запуск тестів в режимі watch:**
```bash
npm run test:watch
```

**Створені тести:**
- `apps/auth/src/auth/auth.service.spec.ts` - тести для AuthService (8 тестів)
- `apps/tickets/src/tickets/tickets.service.spec.ts` - тести для TicketsService (8 тестів)
- `apps/tickets/src/tickets/commands/reserve-ticket.handler.spec.ts` - тести для CQRS handler (1 тест)

**Результат:** 22 тести, всі проходять успішно

## Технології

- **NestJS** - фреймворк для Node.js
- **gRPC** - для комунікації між сервісами (Auth Service ↔ Notifications Service)
- **Kafka** - для асинхронної обробки подій (Tickets Service → Notifications Service)
- **PostgreSQL** - основна база даних (TypeORM)
- **TypeORM** - ORM для роботи з БД, міграції
- **Redis** - кешування (Tickets Service) та зберігання сесій (Auth Service)
- **GraphQL** - API для Tickets Service (Apollo Server)
- **CQRS** - патерн для розділення команд та запитів (Tickets Service)
- **Jest** - фреймворк для тестування
- **Docker Compose** - оркестрація інфраструктури

## Особливості реалізації

### Валідація
- Валідація всіх вхідних даних (email, UUID, паролі)
- Детальні повідомлення про помилки з правильними HTTP статусами
- Валідація на рівні GraphQL resolver та service

### Кешування
- Redis кешування для запитів квитків (TTL 5 хвилин)
- Автоматична інвалідація кешу при бронюванні квитка
- Кешування email користувачів в Notifications Service

### Тестування
- Юніт тести для основних сервісів (22 тести)
- Mock об'єкти для ізоляції тестів
- Покриття тестами основних сценаріїв

