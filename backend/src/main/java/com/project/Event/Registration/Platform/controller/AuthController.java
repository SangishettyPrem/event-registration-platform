package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.requestDto.*;
import com.project.Event.Registration.Platform.dto.responseDto.AuthTokenResponse;
import com.project.Event.Registration.Platform.dto.responseDto.LoginResponse;
import com.project.Event.Registration.Platform.dto.responseDto.UserResponse;
import com.project.Event.Registration.Platform.exception.ApiException;
import com.project.Event.Registration.Platform.service.AuthService;
import com.project.Event.Registration.Platform.service.EmailVerificationService;
import com.project.Event.Registration.Platform.service.PasswordService;
import com.project.Event.Registration.Platform.utils.CookieUtil;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;


@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final CookieUtil cookieUtil;
    private final EmailVerificationService emailVerificationService;
    private final PasswordService passwordService;

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest registerRequest) {
        authService.register(registerRequest);
        return ResponseEntity.ok().body(Map.of(
                "message", "Registration successful. Please check your email for verification.",
                "success", true));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest loginRequest) {
        AuthTokenResponse authTokenResponse = authService.login(loginRequest);

        ResponseCookie cookie = cookieUtil.createRefreshTokenCookie(authTokenResponse.refreshToken());

        LoginResponse loginResponse = new LoginResponse(authTokenResponse.accessToken(), UserResponse.fromEntity(authTokenResponse.user()));

        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(loginResponse);
    }

    @DeleteMapping
    public ResponseEntity<String> deleteAccount() {
        authService.deleteAccount();
        return ResponseEntity.ok("Account deleted successfully");
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refreshAccessToken(@CookieValue(name = CookieUtil.REFRESH_TOKEN_COOKIE_NAME, required = false) String refreshToken) {
        if (refreshToken == null || refreshToken.isEmpty()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token is missing", "REFRESH_TOKEN_MISSING");
        }

        AuthTokenResponse authTokenResponse = authService.refreshAccessToken(refreshToken);
        ResponseCookie cookie = cookieUtil.createRefreshTokenCookie(authTokenResponse.refreshToken());

        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(new TokenResponse(authTokenResponse.accessToken()));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Map<String, Object>> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        emailVerificationService.verifyEmail(request.token());
        return ResponseEntity.ok(Map.of("message", "Email verified successfully. You can now log in.", "success", true));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, Object>> resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        emailVerificationService.resendVerificationEmail(request.email());
        return ResponseEntity.ok(Map.of("message", "If an unverified account exists for this email, a new verification link has been sent.", "success", true));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = CookieUtil.REFRESH_TOKEN_COOKIE_NAME, required = false) String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            authService.logout(refreshToken);
        }

        ResponseCookie cleanCookie = cookieUtil.clearRefreshTokenCookie();

        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cleanCookie.toString()).build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordService.forgotPassword(request);
        return ResponseEntity.ok(Map.of(
                "message", "If an account exists for this email, a password reset link has been sent.",
                "success", true));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, Object>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordService.resetPassword(request);
        ResponseCookie cleanCookie = cookieUtil.clearRefreshTokenCookie();
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cleanCookie.toString()).body(Map.of(
                "message", "Password has been reset successfully. Please log in with your new password.", "success", true));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, Object>> changePassword(Authentication authentication, @Valid @RequestBody ChangePasswordRequest request) {

        passwordService.changePassword(authentication.getName(), request);

        return ResponseEntity.ok().body(Map.of(
                "message", "Password changed successfully. Please log in again.",
                "success", true));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me() {
        return ResponseEntity.ok(authService.getUser());
    }

    public record VerifyEmailRequest(@NotBlank(message = "Token is required") String token) {
    }

    public record ResendVerificationRequest(
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email) {
    }

    public record TokenResponse(String accessToken) {
    }
}
