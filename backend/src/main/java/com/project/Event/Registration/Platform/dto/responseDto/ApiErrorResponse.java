package com.project.Event.Registration.Platform.dto.responseDto;

import java.time.Instant;

public record ApiErrorResponse(String message, String errorCode, Instant timestamp) {
}
