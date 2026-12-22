package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.responseDto.RotatedTokenResult;
import com.project.Event.Registration.Platform.exception.ApiException;
import com.project.Event.Registration.Platform.model.RefreshToken;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.repository.RefreshTokenRepository;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.utils.TokenHashUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;

    @Value("${security.jwt.refresh-token-expiration-days}")
    private Long refreshTokenExpiration;

    @Transactional
    public String createRefreshToken(User user) {
        String rawToken = TokenHashUtil.generateRawToken();
        String hashedToken = TokenHashUtil.hashToken(rawToken);

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setTokenHash(hashedToken);

        refreshToken.setExpiresAt(Instant.now().plus(refreshTokenExpiration, ChronoUnit.DAYS));
        refreshToken.setRevokedAt(null);
        refreshToken.setCreatedAt(Instant.now());

        refreshTokenRepository.save(refreshToken);
        return rawToken;
    }

    @Transactional
    public RotatedTokenResult verifyAndRotate(String rawCookieToken) {
        String hash = TokenHashUtil.hashToken(rawCookieToken);

        RefreshToken existingToken = refreshTokenRepository.findByTokenHash(hash).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token", "INVALID_REFRESH_TOKEN"));

        // 1. Reuse detection: If an already-revoked token is presented, wipe all sessions for this user
        if (existingToken.isRevoked()) {
            refreshTokenRepository.deleteByUser(existingToken.getUser());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected. Please log in again.", "REFRESH_TOKEN_REUSE_DETECTED");
        }

        // 2. Expiration check
        if (existingToken.getExpiresAt().isBefore(Instant.now())) {
            refreshTokenRepository.delete(existingToken);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token has expired. Please log in again.", "REFRESH_TOKEN_EXPIRED");
        }

        if (!userRepository.existsById(existingToken.getUser().getId())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "User associated with this refresh token does not exist.", "USER_NOT_FOUND");
        }

        // 3. Rotate: Revoke the old hash and issue a brand-new raw token + hash
        existingToken.setRevoked(true);
        existingToken.setRevokedAt(Instant.now());
        refreshTokenRepository.save(existingToken);

        User user = existingToken.getUser();
        String newRawToken = createRefreshToken(user);

        return new RotatedTokenResult(newRawToken, user);
    }

    @Transactional
    public void revokeToken(String rawCookieToken) {
        String incomingHash = TokenHashUtil.hashToken(rawCookieToken);

        refreshTokenRepository.findByTokenHash(incomingHash).ifPresent(token -> {
            token.setRevoked(true);
            token.setRevokedAt(Instant.now());
            refreshTokenRepository.save(token);
        });
    }

    @Transactional
    public void revokeAllTokensForUser(User user) {
        refreshTokenRepository.findByUser(user).forEach(token -> {
            token.setRevoked(true);
            token.setRevokedAt(Instant.now());
            refreshTokenRepository.save(token);
        });
    }
}
