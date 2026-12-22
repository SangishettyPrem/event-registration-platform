package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.requestDto.LoginRequest;
import com.project.Event.Registration.Platform.dto.requestDto.RegisterRequest;
import com.project.Event.Registration.Platform.dto.responseDto.AuthTokenResponse;
import com.project.Event.Registration.Platform.dto.responseDto.RotatedTokenResult;
import com.project.Event.Registration.Platform.dto.responseDto.UserResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.model.UserRole;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.security.JwtService;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor

public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final EmailVerificationService emailVerificationService;
    private final SecurityUtils securityUtils;

    @Transactional
    public void register(RegisterRequest request) {
        String email = request.getEmail().toLowerCase(Locale.ROOT).trim();

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            User newUser = new User();
            newUser.setName(request.getName().trim());
            newUser.setEmail(email);
            newUser.setRole(UserRole.ATTENDEE);
            newUser.setVerified(false);
            newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));

            newUser.setCreatedAt(Instant.now());
            newUser.setUpdatedAt(Instant.now());
            User savedUser = userRepository.save(newUser);
            emailVerificationService.sendVerificationToken(savedUser);
            return;
        }
        if (user.isVerified()) {
            ExceptionUtils.conflict("Email already exists", "EMAIL_ALREADY_EXISTS");
        }

        user.setName(request.getName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setEmail(email);
        user.setRole(UserRole.ATTENDEE);
        user.setVerified(false);
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);
        emailVerificationService.sendVerificationToken(user);
    }

    @Transactional
    public AuthTokenResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);

        if (user == null) {
            ExceptionUtils.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            ExceptionUtils.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
        }

        if (!user.isVerified()) {
            ExceptionUtils.forbidden("Email not verified. Please verify your email before logging in.", "EMAIL_NOT_VERIFIED");
        }

        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = refreshTokenService.createRefreshToken(user);

        return new AuthTokenResponse(rawRefreshToken, accessToken, user);
    }

    @Transactional
    public void deleteAccount() {
        User user = securityUtils.getCurrentUser();
        Instant now = Instant.now();

        user.setEmail("deleted_" + user.getId() + "_" + now.toEpochMilli() + "@deleted.local");
        user.setName("Deleted User");
        user.setPasswordHash("DELETED");
        user.setDeletedAt(now);
        user.setVerified(false);
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(now);

        userRepository.save(user);

        refreshTokenService.revokeAllTokensForUser(user);
    }

    public UserResponse getUser() {
        User currentUser = securityUtils.getCurrentUser();
        return UserResponse.fromEntity(currentUser);
    }

    public AuthTokenResponse refreshAccessToken(String token) {
        RotatedTokenResult refreshToken = refreshTokenService.verifyAndRotate(token);
        User user = refreshToken.user();
        String accessToken = jwtService.generateAccessToken(user);
        return new AuthTokenResponse(refreshToken.rawRefreshToken(), accessToken, user);
    }

    public void logout(String token) {
        refreshTokenService.revokeToken(token);
    }
}
