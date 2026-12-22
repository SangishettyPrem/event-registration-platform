package com.project.Event.Registration.Platform.security;

import com.project.Event.Registration.Platform.exception.ApiException;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SecurityUtils {
    private final UserRepository userRepository;

    public Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "User is not authenticated", "USER_NOT_AUTHENTICATED");
        }

        try {
            String userIdStr = jwt.getSubject();
            if (userIdStr == null || userIdStr.isEmpty()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "User ID is missing in token", "USER_ID_MISSING");
            }
            return Long.valueOf(userIdStr);
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid user ID in token", "INVALID_USER_ID");
        }
    }

    public User getCurrentUser() {
        Long userId = getCurrentUserId();
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            ExceptionUtils.unauthorized("User not found or authentication is invalid", "USER_NOT_FOUND_OR_INVALID_AUTH");
        }
        Jwt jwt = (Jwt) authentication.getPrincipal();
        Long tokenVersion = jwt.getClaim("token_version");
        if (tokenVersion == null || !tokenVersion.equals(user.getTokenVersion())) {
            ExceptionUtils.unauthorized("Token version mismatch. Please log in again.", "TOKEN_VERSION_MISMATCH");
        }
        return user;
    }
}
