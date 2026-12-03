# Шпаргалка для защиты CampusEvents: вопросы по коду

Номера строк указаны для текущей версии проекта. Если код изменится, ищите фрагмент по имени класса или метода.

## Где находится `PESSIMISTIC_WRITE`

### 1. Блокировка refresh token

Файл: `backend/src/main/java/ru/campusevents/auth/RefreshSessionRepository.java`, строки **15–16**.

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
Optional<RefreshSession> findByTokenHash(String tokenHash);
```

Метод вызывается в `TokenService.rotate()`, строка **74**:

```java
RefreshSession session = refreshSessions.findByTokenHash(hash(refreshToken))
        .orElseThrow(AuthenticationFailedException::new);
```

**Что ответить:** при поиске refresh-сессии PostgreSQL блокирует найденную строку до завершения транзакции. Поэтому два параллельных запроса не смогут одновременно успешно обновить один refresh token: первый отзовёт его, второй затем увидит, что токен уже отозван.

### 2. Блокировка счётчика попыток входа

Файл: `backend/src/main/java/ru/campusevents/auth/LoginAttemptRepository.java`, строки **11–12**.

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
Optional<LoginAttempt> findByLoginKeyAndIpAddress(String loginKey, String ipAddress);
```

**Что ответить:** блокировка не позволяет параллельным неудачным входам потерять обновление счётчика. Иначе два запроса могли бы одновременно прочитать одинаковое значение и записать одинаковый результат.

### Важно: где блокировки пока нет

При проверке количества мест `PESSIMISTIC_WRITE` не используется. Файл `backend/src/main/java/ru/campusevents/event/AdminEventService.java`, строки **143–144**:

```java
long occupied = registrations.countByEventIdAndStatus(eventId, RegistrationStatus.CONFIRMED)
        + registrations.countByEventIdAndStatus(eventId, RegistrationStatus.ATTENDED);
```

**Что ответить:** `@Transactional` сама по себе не защищает от двух параллельных заявок на последнее место. Для production нужно получать событие с `PESSIMISTIC_WRITE`/`SELECT FOR UPDATE` либо использовать атомарный SQL-запрос.

## Архитектура backend

### Зачем Controller, Service и Repository?

**Ответ:** Controller работает с HTTP, Service содержит бизнес-правила, Repository обращается к БД. Так слои можно изменять и тестировать отдельно.

Пример цепочки:

```text
EventRegistrationController
    → AdminEventService.apply()
        → EventRegistrationRepository.save()
```

### Что делает `@Transactional`?

Пример: `backend/src/main/java/ru/campusevents/event/AdminEventService.java`, строки **130–131**.

```java
@Transactional
public RegistrationResponse apply(UUID eventId, UUID userId) {
```

**Ответ:** метод выполняется внутри транзакции. При необработанном исключении изменения откатываются. `@Transactional(readOnly = true)` используется для операций, которые только читают данные.

### Почему время берётся через `Clock`?

`backend/src/main/java/ru/campusevents/config/SecurityConfig.java`, строки **94–95**:

```java
Clock clock() {
    return Clock.systemUTC();
}
```

**Ответ:** `Clock` внедряется как зависимость, поэтому в тесте можно установить фиксированное время и проверить срок токена, завершение события или напоминание.

### Почему DTO реализованы как `record`?

Пример: `EventService.EventResponse`, `AuthController.AuthResponse`.

**Ответ:** DTO нужны только для передачи данных. `record` делает их неизменяемыми и автоматически создаёт конструктор, методы доступа, `equals` и `hashCode`.

### Почему Entity не возвращаются напрямую?

**Ответ:** Entity отражают внутреннюю модель БД и могут содержать лишние поля и ленивые связи. DTO формируют стабильный и безопасный контракт API.

### Что делает `@EntityGraph`?

`backend/src/main/java/ru/campusevents/event/EventRepository.java`, строки **10–12**:

```java
@EntityGraph(attributePaths = {"category", "program", "tags"})
List<CampusEvent> findAllByStatusOrderByStartsAtAsc(EventStatus status);
```

**Ответ:** категория, программа и теги загружаются вместе с событиями. Это уменьшает количество дополнительных запросов и проблему N+1.

## Безопасность

### Где задаются правила доступа?

`backend/src/main/java/ru/campusevents/config/SecurityConfig.java`, строки **39–50**.

```java
.requestMatchers("/api/admin/**").hasRole("ADMIN")
.requestMatchers(HttpMethod.GET, "/api/events", "/api/events/**").permitAll()
.anyRequest().authenticated()
```

**Ответ:** просмотр событий публичный, административные endpoint требуют роль `ADMIN`, остальные запросы требуют аутентификацию.

### Что означает `STATELESS`?

`backend/src/main/java/ru/campusevents/config/SecurityConfig.java`, строка **42**:

```java
.sessionManagement(session ->
        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
```

**Ответ:** Spring не хранит обычную серверную HTTP-сессию. Каждый защищённый запрос содержит JWT.

### Почему отключён CSRF?

`backend/src/main/java/ru/campusevents/config/SecurityConfig.java`, строка **41**:

```java
.csrf(csrf -> csrf.disable())
```

**Ответ:** защищённые запросы используют JWT в заголовке `Authorization`, который браузер не добавляет автоматически. Refresh cookie имеет `SameSite=Strict`. Для production refresh endpoint можно дополнительно защитить CSRF-токеном и проверкой `Origin`.

### Где настраивается BCrypt?

`backend/src/main/java/ru/campusevents/config/SecurityConfig.java`, строки **65–66**:

```java
PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
}
```

**Ответ:** пароли хранятся как BCrypt-хеши. `12` — cost factor: он замедляет перебор, но увеличивает стоимость проверки.

### Для чего нужен `DUMMY_HASH`?

`backend/src/main/java/ru/campusevents/auth/AuthService.java`, строки **16** и **56**:

```java
private static final String DUMMY_HASH = "$2a$12$...";

String hash = user == null ? DUMMY_HASH : user.getPasswordHash();
```

**Ответ:** даже для неизвестного email выполняется BCrypt-проверка. По времени ответа сложнее определить, зарегистрирован ли пользователь.

### Зачем ловится `DataIntegrityViolationException`?

`backend/src/main/java/ru/campusevents/auth/AuthService.java`, строки **44–48**:

```java
try {
    users.saveAndFlush(user);
} catch (DataIntegrityViolationException exception) {
    throw new EmailAlreadyExistsException();
}
```

**Ответ:** предварительная проверка email может не заметить параллельную регистрацию. Ограничение `UNIQUE` в БД остаётся окончательной защитой, а техническое исключение преобразуется в понятную ошибку API.

### Где генерируется refresh token?

`backend/src/main/java/ru/campusevents/auth/TokenService.java`, строки **60–62**:

```java
byte[] refreshBytes = new byte[32];
secureRandom.nextBytes(refreshBytes);
String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(refreshBytes);
```

**Ответ:** используется криптографический `SecureRandom`. В БД сохраняется SHA-256-хеш токена, а не исходное значение.

### Как работает ротация refresh token?

`backend/src/main/java/ru/campusevents/auth/TokenService.java`, строки **71–87**.

```java
@Transactional
public TokenPair rotate(String refreshToken, String ipAddress, String userAgent) {
    RefreshSession session = refreshSessions.findByTokenHash(hash(refreshToken))
            .orElseThrow(AuthenticationFailedException::new);
    // Проверка срока и отзыва
    session.revoke(now);
    return issue(session.getUser(), ipAddress, userAgent);
}
```

**Ответ:** старый токен отзывается, а пользователю выдаётся новая пара токенов. Репозиторий блокирует строку через `PESSIMISTIC_WRITE`.

## Регистрации и QR

### Где создаётся заявка?

`backend/src/main/java/ru/campusevents/event/AdminEventService.java`, строки **130–146**.

```java
@Transactional
public RegistrationResponse apply(UUID eventId, UUID userId) {
    CampusEvent event = events.findById(eventId).orElseThrow(EventNotFoundException::new);
    // Проверка времени и повторной заявки
    EventRegistration registration = new EventRegistration(UUID.randomUUID(), event, user, now);
    // Проверка вместимости
    if (capacity != null && occupied >= capacity) registration.putOnWaitlist(now);
    return RegistrationResponse.from(registrations.save(registration));
}
```

**Ответ:** проверяется существование события, его время, отсутствие повторной заявки и количество мест. Затем создаётся `PENDING` или `WAITLISTED` заявка.

### Как предотвращается повторная заявка?

В сервисе:

```java
if (registrations.findByEventIdAndUserId(eventId, userId).isPresent()) {
    throw new RegistrationConflictException("Вы уже подавали заявку на это событие");
}
```

В миграции `backend/src/main/resources/db/migration/V5__event_registrations.sql`:

```sql
CONSTRAINT uq_event_registration UNIQUE (event_id, user_id)
```

**Ответ:** сервис возвращает понятную ошибку, а БД защищает данные даже при одновременных запросах.

### Где создаётся check-in-код?

`backend/src/main/java/ru/campusevents/event/EventRegistration.java`, строки **40–45**:

```java
public void changeStatus(RegistrationStatus status, Instant now) {
    this.status = status;
    this.updatedAt = now;
    if (status == RegistrationStatus.CONFIRMED) {
        if (qrToken == null) qrToken = UUID.randomUUID();
        if (checkInCode == null) checkInCode = generateCheckInCode();
    }
}
```

Генератор расположен в том же файле, начиная со строки **55**.

**Ответ:** код создаётся только при подтверждении и не меняется при повторном сохранении подтверждённой заявки.

### Где выполняется check-in?

`backend/src/main/java/ru/campusevents/event/EventEngagementService.java`, строки **57–75**.

```java
if (registration.getStatus() == RegistrationStatus.ATTENDED) {
    throw new RegistrationConflictException("Вход уже был подтверждён");
}
if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
    throw new RegistrationConflictException("Регистрация не подтверждена");
}
registration.checkIn(Instant.now(clock));
```

**Ответ:** принимается только подтверждённая регистрация. Повторное сканирование отклоняется, затем сохраняются статус `ATTENDED` и время входа.

### Подписан ли QR-токен и есть ли у него срок?

**Ответ:** пока нет. В текущем MVP это случайный UUID и короткий код. Для production нужен подписанный короткоживущий токен, rate limit и журнал операций.

### Проверяются ли переходы статусов события?

`backend/src/main/java/ru/campusevents/event/CampusEvent.java`, строка **113**:

```java
public void changeStatus(EventStatus status) { this.status = status; }
```

**Ответ:** сейчас выполняется прямое изменение. Следующий шаг — явно описать допустимые переходы и запретить, например, `CANCELLED → PUBLISHED`.

## Отзывы и ошибки

### Где проверяется право оставить отзыв?

`backend/src/main/java/ru/campusevents/event/EventEngagementService.java`, строки **40–49**.

```java
if (registration.getStatus() != RegistrationStatus.ATTENDED) {
    throw new RegistrationConflictException("Оставить отзыв можно после отметки о посещении");
}
if (registration.getEvent().getEndsAt().isAfter(now)) {
    throw new RegistrationConflictException("Оставить отзыв можно после окончания события");
}
```

**Ответ:** отзыв доступен только реально отмеченному участнику после окончания события.

### Где исключения превращаются в HTTP-ответы?

`backend/src/main/java/ru/campusevents/auth/ApiExceptionHandler.java`, начиная со строки **15**:

```java
@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(EventNotFoundException.class)
    // ...
    @ExceptionHandler(RegistrationConflictException.class)
}
```

**Ответ:** единый обработчик возвращает согласованный формат ошибок и правильные HTTP-коды: `400`, `401`, `404`, `409`, `429`.

## Frontend

### Зачем нужна переменная `refreshPromise`?

`frontend/src/api/auth.ts`, строки **23** и **74–80**:

```ts
let refreshPromise: Promise<AuthResponse> | null = null

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = request<AuthResponse>('/api/auth/refresh', { method: 'POST' })
      .then(rememberTokens)
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}
```

**Ответ:** если несколько запросов одновременно требуют обновления сессии, они ожидают один общий refresh-запрос. Это также согласуется с одноразовой ротацией refresh token.

### Что делает `invalidateQueries`?

`frontend/src/api/admin.ts`, например строка **23**:

```ts
onSuccess: () => {
  void client.invalidateQueries({ queryKey: ['admin', 'events'] })
  void client.invalidateQueries({ queryKey: ['events'] })
}
```

**Ответ:** после изменения серверных данных TanStack Query помечает кеш устаревшим и получает актуальные события и счётчики.

### Зачем `useDeferredValue`?

`frontend/src/App.tsx`, строка **136**:

```ts
const deferredQuery = useDeferredValue(query)
```

**Ответ:** строка ввода обновляется сразу, а фильтрация большого списка может выполняться с меньшим приоритетом. Интерфейс остаётся отзывчивым.

### Где хранится access token?

`frontend/src/api/auth.ts`, строка **22**:

```ts
let accessToken: string | null = null
```

**Ответ:** access token хранится только в памяти, а после перезагрузки восстанавливается через `HttpOnly` refresh cookie. Это безопаснее постоянного хранения access token в `localStorage`.

## Самые опасные вопросы

1. Почему для лимита мест нет блокировки?
2. Почему QR-токен не имеет срока действия?
3. Почему переходы статусов не проверяются доменной моделью?
4. Почему `/admin` не защищён отдельным frontend route guard?
5. Почему очередь ожидания не продвигается автоматически?
6. Почему часть backend-тестов требует вручную запущенную PostgreSQL?

Универсальная честная формулировка:

> Это ограничение текущего MVP. Я понимаю технический риск: могу показать место в коде и объяснить следующий шаг до production-реализации.
