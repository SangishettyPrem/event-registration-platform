package com.project.Event.Registration.Platform.mapper;

import com.project.Event.Registration.Platform.dto.requestDto.CreateEventRequest;
import com.project.Event.Registration.Platform.dto.responseDto.EventResponse;
import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.EventStatus;
import com.project.Event.Registration.Platform.model.User;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class EventMapper {
    public Event toEntity(CreateEventRequest request, User creator) {
        Event event = new Event();

        event.setOrganizer(creator);
        event.setCreatedBy(creator);
        event.setTitle(request.title());
        event.setDescription(request.description());
        event.setCategory(request.category());
        event.setVenue(request.venue());
        event.setStartAt(request.startAt());
        event.setEndAt(request.endAt());
        event.setRegistrationStartAt(request.registrationStartAt());
        event.setRegistrationEndAt(request.registrationEndAt());
        event.setMaxCapacity(request.maxCapacity());
        event.setTicketPrice(request.ticketPrice());

        return event;
    }

    public EventResponse toResponse(Event event) {
        Instant now = Instant.now();
        boolean isRegistrationOpen = event.getStatus() == EventStatus.PUBLISHED &&
                !now.isBefore(event.getRegistrationStartAt())
                && !now.isAfter(event.getRegistrationEndAt());

        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getCategory(),
                event.getVenue(),
                new EventResponse.OrganizerSummary(
                        event.getOrganizer().getId(),
                        event.getOrganizer().getName()
                ),
                event.getStartAt(),
                event.getEndAt(),
                event.getRegistrationStartAt(),
                event.getRegistrationEndAt(),
                event.getMaxCapacity(),
                event.getTicketPrice(),
                "INR",
                event.getStatus(),
                isRegistrationOpen,
                event.getPublishedAt(),
                event.getCancelledAt(),
                event.getCancellationReason(),
                event.getRegisteredCount(),
                event.getCreatedAt(),
                event.getUpdatedAt(),
                event.getVersion()
        );
    }
}
