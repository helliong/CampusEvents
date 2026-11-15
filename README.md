# CampusEvents

CampusEvents — платформа для публикации университетских мероприятий, регистрации участников, управления листом ожидания, проверки входа по QR-коду, отзывов и уведомлений.

## Структура

- `frontend` — клиентское приложение React.
- `backend` — REST API на Spring Boot.
- `compose.yaml` — локальная PostgreSQL.

## Стек

### Frontend

- React 19, TypeScript, Vite
- React Router
- TanStack Query
- Axios
- React Hook Form + Zod
- ESLint

### Backend

- Java 21, Spring Boot 3.5
- Spring Web, Spring Security, Spring Data JPA
- Bean Validation
- PostgreSQL, Flyway
- Springdoc OpenAPI
- Maven

### Инфраструктура

- PostgreSQL 17
- Docker Compose

## Локальный запуск

1. Запустить базу данных: `docker compose up -d`.
2. Запустить API из `backend`: `mvnw.cmd spring-boot:run` (Windows) или `mvn spring-boot:run`, если Maven установлен.
3. Запустить интерфейс из `frontend`: `npm run dev`.

PostgreSQL из Docker опубликован на `localhost:5433`, потому что стандартный `5432` часто занят локальной установкой PostgreSQL. Порт можно изменить через `POSTGRES_PORT` и `CAMPUS_DB_URL`.

Frontend откроется на `http://localhost:5173`, API — на `http://localhost:8080`, Swagger UI — на `http://localhost:8080/swagger-ui.html`.

Параметры подключения к БД по умолчанию находятся в `.env.example` и `backend/src/main/resources/application.yml`. Секреты в репозиторий добавлять не следует.

## Ближайшие этапы

1. Подготовить экраны в Figma и зафиксировать дизайн-систему.
2. Спроектировать роли, статусы регистрации и ER-модель.
3. Реализовать авторизацию, каталог и карточку мероприятия.
4. Добавить регистрацию, лист ожидания и QR-проверку.

