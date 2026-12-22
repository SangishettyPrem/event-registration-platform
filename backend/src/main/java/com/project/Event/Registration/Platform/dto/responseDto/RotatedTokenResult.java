package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.User;

public record RotatedTokenResult(String rawRefreshToken, User user) {
}
