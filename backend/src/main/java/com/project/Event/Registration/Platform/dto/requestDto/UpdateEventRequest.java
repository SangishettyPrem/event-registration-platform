package com.project.Event.Registration.Platform.dto.requestDto;

import com.project.Event.Registration.Platform.model.EventCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@NoArgsConstructor
public class UpdateEventRequest {

    // Optional client-supplied version for stale-edit detection (Section 10)
    private Long version;

    @Size(min = 5, max = 200, message = "Title must be between 5 and 200 characters")
    private String title;
    private boolean titleProvided;

    @Size(min = 20, max = 5000, message = "Description must be between 20 and 5000 characters")
    private String description;
    private boolean descriptionProvided;

    private EventCategory category;
    private boolean categoryProvided;

    @Size(max = 255, message = "Venue must not exceed 255 characters")
    private String venue;
    private boolean venueProvided;

    private Instant startAt;
    private boolean startAtProvided;

    private Instant endAt;
    private boolean endAtProvided;

    private Instant registrationStartAt;
    private boolean registrationStartAtProvided;

    private Instant registrationEndAt;
    private boolean registrationEndAtProvided;

    @Positive(message = "Max capacity must be a positive number")
    private Integer maxCapacity;
    private boolean maxCapacityProvided;

    @DecimalMin(value = "0.0", message = "Ticket price must be zero or greater")
    @Digits(integer = 8, fraction = 2, message = "Ticket price must have at most 8 integer digits and 2 decimal places")
    private BigDecimal ticketPrice;
    private boolean ticketPriceProvided;

    public void setVersion(Long version) {
        this.version = version;
    }

    public void setTitle(String title) {
        this.titleProvided = true;
        this.title = (title != null) ? title.trim() : null;
    }

    public void setDescription(String description) {
        this.descriptionProvided = true;
        this.description = (description != null) ? description.trim() : null;
    }

    public void setCategory(EventCategory category) {
        this.categoryProvided = true;
        this.category = category;
    }

    public void setVenue(String venue) {
        this.venueProvided = true;
        this.venue = (venue != null) ? venue.trim() : null;
    }

    public void setStartAt(Instant startAt) {
        this.startAtProvided = true;
        this.startAt = startAt;
    }

    public void setEndAt(Instant endAt) {
        this.endAtProvided = true;
        this.endAt = endAt;
    }

    public void setRegistrationStartAt(Instant registrationStartAt) {
        this.registrationStartAtProvided = true;
        this.registrationStartAt = registrationStartAt;
    }

    public void setRegistrationEndAt(Instant registrationEndAt) {
        this.registrationEndAtProvided = true;
        this.registrationEndAt = registrationEndAt;
    }

    public void setMaxCapacity(Integer maxCapacity) {
        this.maxCapacityProvided = true;
        this.maxCapacity = maxCapacity;
    }

    public void setTicketPrice(BigDecimal ticketPrice) {
        this.ticketPriceProvided = true;
        this.ticketPrice = ticketPrice;
    }
}
