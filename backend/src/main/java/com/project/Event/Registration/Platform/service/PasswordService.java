package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.requestDto.ChangePasswordRequest;
import com.project.Event.Registration.Platform.dto.requestDto.ForgotPasswordRequest;
import com.project.Event.Registration.Platform.dto.requestDto.ResetPasswordRequest;
import com.project.Event.Registration.Platform.exception.ApiException;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.PasswordResetToken;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.repository.PasswordResetTokenRepository;
import com.project.Event.Registration.Platform.repository.RefreshTokenRepository;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.utils.TokenHashUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class PasswordService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    @Value("${app.password-reset.expiration-minutes:15}")
    private long resetExpirationMinutes;

    // 1. FORGOT PASSWORD (Public)
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        // Anti-enumeration: Silently return if email doesn't exist
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(user -> {
            // Cooldown check: Prevent spamming reset emails within 60 seconds
            resetTokenRepository.findTopByUserOrderByCreatedAtDesc(user).ifPresent(lastToken -> {
                if (lastToken.getCreatedAt().isAfter(Instant.now().minus(60, ChronoUnit.SECONDS))) {
                    ExceptionUtils.tooManyRequests("Please wait 60 seconds before requesting another reset link", "TOO_MANY_REQUESTS");
                }
            });

            // Invalidate any previous unused reset tokens
            resetTokenRepository.invalidateAllActiveTokensForUser(user);

            String rawToken = TokenHashUtil.generateRawToken();
            String tokenHash = TokenHashUtil.hashToken(rawToken);

            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setUser(user);
            resetToken.setTokenHash(tokenHash);
            resetToken.setExpiresAt(Instant.now().plus(resetExpirationMinutes, ChronoUnit.MINUTES));
            resetToken.setUsed(false);

            resetTokenRepository.save(resetToken);
            emailService.sendPasswordResetEmail(user.getEmail(), user.getName(), rawToken);
        });
    }

    // 2. RESET PASSWORD USING TOKEN (Public)
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String tokenHash = TokenHashUtil.hashToken(request.token());

        PasswordResetToken resetToken = resetTokenRepository.findByTokenHash(tokenHash).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid or malformed password reset token", "INVALID_TOKEN"));

        if (resetToken.isUsed()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This password reset link has already been used", "TOKEN_ALREADY_USED");
        }

        if (resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password reset link has expired. Please request a new one.", "TOKEN_EXPIRED");
        }

        User user = resetToken.getUser();

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be different from your previous password", "NEW_PASSWORD_SAME_AS_OLD");
        }

        // Update password, mark token used, and verify email if unverified
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setVerified(true); // Proves ownership of email inbox
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);

        // Security standard: Log out all active sessions across all devices
        refreshTokenRepository.deleteByUser(user);
    }

    // 3. CHANGE PASSWORD WHILE LOGGED IN (Authenticated)
    @Transactional
    public void changePassword(String userId, ChangePasswordRequest request) {
        User user = userRepository.findById(Long.valueOf(userId)).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found", "USER_NOT_FOUND"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect", "CURRENT_PASSWORD_INCORRECT");
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be different from your current password", "NEW_PASSWORD_SAME_AS_OLD");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }
}
