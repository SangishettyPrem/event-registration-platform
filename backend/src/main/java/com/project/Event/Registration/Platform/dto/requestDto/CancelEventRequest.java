package com.project.Event.Registration.Platform.dto.requestDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelEventRequest(
        @NotBlank(message = "Cancellation reason is required")
        @Size(max = 500, message = "Cancellation reason must not exceed 500 characters")
        String reason
) {
    public CancelEventRequest {
        if (reason != null && !reason.isBlank()) reason = reason.trim();
    }
}
