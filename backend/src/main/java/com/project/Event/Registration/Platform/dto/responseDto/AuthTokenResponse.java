package com.project.Event.Registration.Platform.dto.responseDto;

import com.project.Event.Registration.Platform.model.User;

public record AuthTokenResponse(String refreshToken, String accessToken, User user) {
}
