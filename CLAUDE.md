# ikorka-coo-backend — контекст для Claude Code

## Що це
Повністю окремий бекенд для панелі СОО (`ikorka-coo` фронтенд). НЕ
підключений до `task-dashboard-backend` — власний Railway-сервіс,
власна Postgres-база, власні PIN'и. Нічого спільного з
`ikorka-sysadmin` / `ikorka-luiza` / `task-dashboard`.

## Стек
- Node.js + Express (`server.js`)
- PostgreSQL, доступ через `pg` (Pool, `DATABASE_URL`)
- Деплой: Railway, автодеплой при пуші в `main`
- Схема: `schema.sql` — виконується вручну через Railway → Postgres →
  Data, НЕ автоматично при деплої

## Авторизація
PIN у заголовку `x-pin`. Три PIN'и, всі з однаковим повним
read/write-доступом (це маленький інструмент для кількох довірених
людей, не система з розділеними ролями):
- `COO_PIN`, `OWNER_PIN`, `EVGENIYA_PIN` — змінні середовища на
  Railway, в коді не хардкодяться.

## Таблиці
- `coo_daily_tasks` (id, text, done, completed_at, created_at)
- `coo_assigned_tasks` (id, title, from_user, status, started_at,
  finished_at, report, created_at) — `report` редагується незалежно
  від статусу (навіть після "done")

## Важливо при змінах
- Зміни в `schema.sql` НЕ застосовуються автоматично — після зміни
  схеми потрібно вручну виконати новий SQL у Railway → Postgres → Data.
- Не хардкодити PIN або DATABASE_URL у коді — тільки через `process.env`.
- Не підключати цей сервіс до бази інших панелей — ізоляція навмисна.
