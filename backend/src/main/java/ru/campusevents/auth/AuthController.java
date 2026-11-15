package ru.campusevents.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.campusevents.config.SecurityProperties;
import ru.campusevents.user.AppUser;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final String REFRESH_COOKIE = "campus_refresh";

    private final AuthService authService;
    private final TokenService tokenService;
    private final SecurityProperties properties;

    public AuthController(AuthService authService, TokenService tokenService, SecurityProperties properties) {
        this.authService = authService;
        this.tokenService = tokenService;
        this.properties = properties;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest body, HttpServletRequest request) {
        return withTokens(authService.register(body.firstName(), body.lastName(), body.email(), body.password(),
                clientIp(request), request.getHeader(HttpHeaders.USER_AGENT)));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        return withTokens(authService.login(body.email(), body.password(), clientIp(request),
                request.getHeader(HttpHeaders.USER_AGENT)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletRequest request) {
        if (refreshToken == null || refreshToken.isBlank()) throw new AuthenticationFailedException();
        return withTokens(tokenService.rotate(refreshToken, clientIp(request), request.getHeader(HttpHeaders.USER_AGENT)));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            JwtAuthenticationToken authentication) {
        tokenService.revokeRefresh(refreshToken);
        tokenService.revokeAccess(authentication.getToken().getId(), authentication.getToken().getExpiresAt());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .build();
    }

    @PostMapping("/change-email")
    public ResponseEntity<AuthResponse> changeEmail(
            @Valid @RequestBody ChangeEmailRequest body,
            JwtAuthenticationToken authentication,
            HttpServletRequest request) {
        TokenService.TokenPair pair = authService.changeEmail(
                UUID.fromString(authentication.getName()), body.currentPassword(), body.newEmail(),
                clientIp(request), request.getHeader(HttpHeaders.USER_AGENT)
        );
        tokenService.revokeAccess(authentication.getToken().getId(), authentication.getToken().getExpiresAt());
        return withTokens(pair);
    }

    @PostMapping("/change-password")
    public ResponseEntity<AuthResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest body,
            JwtAuthenticationToken authentication,
            HttpServletRequest request) {
        TokenService.TokenPair pair = authService.changePassword(
                UUID.fromString(authentication.getName()), body.currentPassword(), body.newPassword(),
                clientIp(request), request.getHeader(HttpHeaders.USER_AGENT)
        );
        tokenService.revokeAccess(authentication.getToken().getId(), authentication.getToken().getExpiresAt());
        return withTokens(pair);
    }

    private ResponseEntity<AuthResponse> withTokens(TokenService.TokenPair pair) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(pair.refreshToken()).toString())
                .body(new AuthResponse(pair.accessToken(), pair.accessExpiresAt(), UserResponse.from(pair.user())));
    }

    private ResponseCookie refreshCookie(String value) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(properties.secureCookies())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(properties.refreshTokenTtl())
                .build();
    }

    private ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(properties.secureCookies())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(Duration.ZERO)
                .build();
    }

    private String clientIp(HttpServletRequest request) {
        return request.getRemoteAddr() == null ? "unknown" : request.getRemoteAddr();
    }

    public record LoginRequest(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 8, max = 128) String password
    ) {
    }

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 80) String firstName,
            @NotBlank @Size(min = 2, max = 80) String lastName,
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 8, max = 128)
            @Pattern(regexp = "(?s)(?=.*\\p{Ll})(?=.*\\p{Lu})(?=.*\\d).+",
                    message = "must contain lowercase, uppercase and numeric characters") String password
    ) {
    }

    public record ChangeEmailRequest(
            @NotBlank @Size(min = 8, max = 128) String currentPassword,
            @NotBlank @Email @Size(max = 320) String newEmail
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank @Size(min = 8, max = 128) String currentPassword,
            @NotBlank @Size(min = 8, max = 128)
            @Pattern(regexp = "(?s)(?=.*\\p{Ll})(?=.*\\p{Lu})(?=.*\\d).+",
                    message = "must contain lowercase, uppercase and numeric characters") String newPassword
    ) {
    }

    public record AuthResponse(String accessToken, Instant accessExpiresAt, UserResponse user) {
    }

    public record UserResponse(UUID id, String email, String displayName, String role) {
        static UserResponse from(AppUser user) {
            return new UserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole());
        }
    }
}
