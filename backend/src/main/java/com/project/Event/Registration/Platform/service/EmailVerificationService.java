package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.EmailVerificationToken;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.repository.EmailVerificationTokenRepository;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.utils.TokenHashUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class EmailVerificationService {
    private final EmailVerificationTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    @Value("${app.verification.expiration-minutes:30}")
    private long expirationMinutes;

    @Transactional
    public void sendVerificationToken(User user) {

        // Invalidated any existing tokens for the user
        tokenRepository.markTokenAsUsedByUserId(user);

        // Generate raw token and save it to the database
        String rawToken = TokenHashUtil.generateRawToken();
        String tokenHash = TokenHashUtil.hashToken(rawToken);

        EmailVerificationToken verificationToken = new EmailVerificationToken();
        verificationToken.setUser(user);
        verificationToken.setTokenHash(tokenHash);
        verificationToken.setUsed(false);
        verificationToken.setExpiresAt(Instant.now().plus(expirationMinutes, ChronoUnit.MINUTES));
        verificationToken.setCreatedAt(Instant.now());

        tokenRepository.save(verificationToken);

        emailService.sendVerificationEmail(user.getEmail(), user.getName(), rawToken);
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        String tokenHash = TokenHashUtil.hashToken(rawToken);

        EmailVerificationToken verificationToken = tokenRepository.findByTokenHash(tokenHash).orElse(null);

        if (verificationToken == null) {
            ExceptionUtils.badRequest("Invalid or expired verification token.", "INVALID_VERIFICATION_TOKEN");
        }

        if (verificationToken.isUsed()) {
            ExceptionUtils.badRequest("This verification token has already been used.", "VERIFICATION_TOKEN_ALREADY_USED");
        }

        if (verificationToken.getExpiresAt().isBefore(Instant.now())) {
            ExceptionUtils.badRequest("Verification link has expired. Please request a new one.", "VERIFICATION_TOKEN_EXPIRED");
        }

        verificationToken.setUsed(true);
        tokenRepository.save(verificationToken);

        User user = verificationToken.getUser();
        user.setVerified(true);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }

    @Transactional
    public void resendVerificationEmail(String email) {
        // Anti-enumeration: Silently exit if user doesn't exist or is already verified
        userRepository.findByEmail(email.trim().toLowerCase()).ifPresent(user -> {
            if (user.isVerified()) {
                return;
            }

            // Cooldown check: Prevent spamming emails more than once every 60 seconds
            tokenRepository.findTopByUserOrderByCreatedAtDesc(user).ifPresent(lastToken -> {
                if (lastToken.getCreatedAt().isAfter(Instant.now().minusSeconds(60))) {
                    ExceptionUtils.tooManyRequests("Please wait 60 seconds before requesting another email", "TOO_MANY_REQUESTS");
                }
            });

            sendVerificationToken(user);
        });
    }
}
