package ru.campusevents.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import ru.campusevents.event.EventNotFoundException;
import ru.campusevents.event.RegistrationConflictException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(EventNotFoundException.class)
    ResponseEntity<ApiError> eventNotFound() {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiError("EVENT_NOT_FOUND", "Мероприятие не найдено.", null, null));
    }

    @ExceptionHandler(AuthenticationFailedException.class)
    ResponseEntity<ApiError> invalidCredentials() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ApiError("INVALID_CREDENTIALS", "Неверная почта или пароль.", null, null));
    }

    @ExceptionHandler(EmailAlreadyExistsException.class)
    ResponseEntity<ApiError> emailAlreadyExists() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiError("EMAIL_ALREADY_EXISTS", "Аккаунт с такой почтой уже существует.", null, null));
    }

    @ExceptionHandler(CurrentPasswordInvalidException.class)
    ResponseEntity<ApiError> currentPasswordInvalid() {
        return ResponseEntity.badRequest()
                .body(new ApiError("CURRENT_PASSWORD_INVALID", "Текущий пароль указан неверно.", null, null));
    }

    @ExceptionHandler(TooManyLoginAttemptsException.class)
    ResponseEntity<ApiError> tooManyAttempts(TooManyLoginAttemptsException exception) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(new ApiError("TOO_MANY_ATTEMPTS", "Слишком много попыток входа. Попробуйте позже.",
                        exception.getRetryAt(), null));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> validation(MethodArgumentNotValidException exception) {
        Map<String, String> fields = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors()
                .forEach(error -> fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return ResponseEntity.badRequest()
                .body(new ApiError("VALIDATION_ERROR", "Проверьте заполнение полей.", null, fields));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ApiError> invalidArgument(IllegalArgumentException exception) {
        return ResponseEntity.badRequest()
                .body(new ApiError("INVALID_ARGUMENT", exception.getMessage(), null, null));
    }

    @ExceptionHandler(RegistrationConflictException.class)
    ResponseEntity<ApiError> registrationConflict(RegistrationConflictException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiError("REGISTRATION_CONFLICT", exception.getMessage(), null, null));
    }

    public record ApiError(String code, String message, Instant retryAt, Map<String, String> fields) {
    }
}
