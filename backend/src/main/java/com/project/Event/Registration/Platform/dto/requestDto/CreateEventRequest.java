package com.project.Event.Registration.Platform.dto.requestDto;

import com.project.Event.Registration.Platform.model.EventCategory;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public record CreateEventRequest(

        @NotBlank(message = "Title is required")
        @Size(min = 5, max = 200, message = "Title must be between 5 and 200 characters")
        String title,

        @NotBlank(message = "Description is required")
        @Size(min = 10, message = "Description must be at least 10 characters")
        String description,

        @NotNull(message = "Category is required")
        EventCategory category,

        @NotBlank(message = "Venue is required")
        @Size(max = 255, message = "Venue must not exceed 255 characters")
        String venue,

        @NotNull(message = "Start time is required")
        Instant startAt,

        @NotNull(message = "End time is required")
        Instant endAt,

        @NotNull(message = "Registration start time is required")
        Instant registrationStartAt,

        @NotNull(message = "Registration end time is required")
        Instant registrationEndAt,

        @NotNull(message = "Max capacity is required")
        @Positive(message = "Max capacity must be a positive number")
        Integer maxCapacity,

        @NotNull(message = "Ticket price is required")
        @DecimalMin(value = "0.0", message = "Ticket price must be greater than 0")
        @Digits(integer = 8, fraction = 2, message = "Ticket price must have at most 8 integer digits and 2 decimal places")
        BigDecimal ticketPrice
) {
    public CreateEventRequest {
        if (title != null) title = title.trim();
        if (description != null) description = description.trim();
        if (venue != null) venue = venue.trim();
    }
}
