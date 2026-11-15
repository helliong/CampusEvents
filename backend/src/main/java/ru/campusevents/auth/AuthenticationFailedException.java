package ru.campusevents.auth;

public class AuthenticationFailedException extends RuntimeException {
    public AuthenticationFailedException() {
        super("Invalid credentials");
    }

    public AuthenticationFailedException(String message) {
        super(message);
    }
}
