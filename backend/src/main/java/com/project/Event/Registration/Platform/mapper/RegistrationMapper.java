package com.project.Event.Registration.Platform.mapper;

import com.project.Event.Registration.Platform.dto.responseDto.EventSummaryResponse;
import com.project.Event.Registration.Platform.dto.responseDto.RegistrationResponse;
import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.Registration;
import org.springframework.stereotype.Component;

@Component
public class RegistrationMapper {
    public RegistrationResponse toResponse(Registration registration) {
        Event event = registration.getEvent();

        EventSummaryResponse eventResponse =
                new EventSummaryResponse(
                        event.getId(),
                        event.getTitle(),
                        event.getTicketPrice(),
                        event.getStatus(),
                        event.getMaxCapacity(),
                        event.getRegisteredCount(),
                        event.getAvailableCapacity(),
                        event.getRegistrationStartAt(),
                        event.getRegistrationEndAt()
                );
        return new RegistrationResponse(
                registration.getId(),
                eventResponse,
                registration.getStatus(),
                registration.getRegisteredAt(),
                registration.getCancelledAt(),
                registration.getExpiresAt()
        );
    }
}
