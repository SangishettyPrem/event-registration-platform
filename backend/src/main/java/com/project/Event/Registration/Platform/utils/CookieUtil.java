package com.project.Event.Registration.Platform.utils;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class CookieUtil {
    public static final String REFRESH_TOKEN_COOKIE_NAME = "refresh_token";

    @Value("${security.jwt.refresh-token-expiration-days}")
    private long refreshTokenExpirationDays;
    @Value("${security.cookie.secure:false}")
    private boolean secureCookie;

    public ResponseCookie createRefreshTokenCookie(String refreshToken) {
        return ResponseCookie.from(REFRESH_TOKEN_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(Duration.ofDays(refreshTokenExpirationDays))
                .sameSite("Strict")
                .build();
    }

    public ResponseCookie clearRefreshTokenCookie() {
        return ResponseCookie.from(REFRESH_TOKEN_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(0)
                .sameSite("Strict")
                .build();
    }
}
