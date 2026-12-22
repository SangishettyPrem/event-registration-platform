package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.User;

import java.time.Instant;

public record UserResponse(Long id, String name, String email, String role, Boolean isVerified,
                           Instant createdAt) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().toString(),
                user.isVerified(),
                user.getCreatedAt());
    }
}
