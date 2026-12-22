package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.requestDto.CancelEventRequest;
import com.project.Event.Registration.Platform.dto.requestDto.CreateEventRequest;
import com.project.Event.Registration.Platform.dto.requestDto.UpdateEventRequest;
import com.project.Event.Registration.Platform.dto.responseDto.EventResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.RegistrationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.WaitlistResponse;
import com.project.Event.Registration.Platform.service.EventService;
import com.project.Event.Registration.Platform.service.WaitlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/events")
public class EventController {
    private final EventService eventService;
    private final WaitlistService waitlistService;

    @GetMapping
    public ResponseEntity<PageResponse<EventResponse>> getAllEvents(@PageableDefault(size = 10, page = 0, direction = Sort.Direction.DESC, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getAllEvents(pageable));
    }

    @PostMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> createEvent(@Valid @RequestBody CreateEventRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED.value()).body(eventService.createEvent(request));
    }

    @GetMapping("/{eventId}")
    public ResponseEntity<EventResponse> getEventById(@PathVariable Long eventId) {
        return ResponseEntity.ok().body(eventService.getEventById(eventId));
    }

    @PatchMapping("/{eventId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ORGANIZER')")
    public ResponseEntity<EventResponse> updateEvent(@PathVariable Long eventId, @Valid @RequestBody UpdateEventRequest request) {
        return ResponseEntity.ok().body(eventService.updateEvent(eventId, request));
    }

    @PatchMapping("/{eventId}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'ORGANIZER')")
    public ResponseEntity<EventResponse> cancelEvent(@PathVariable Long eventId, @Valid @RequestBody CancelEventRequest request) {
        String cancellationReason = request.reason();
        return ResponseEntity.ok().body(eventService.cancelEvent(eventId, cancellationReason));
    }

    @PatchMapping("/{eventId}/publish")
    @PreAuthorize("hasAnyRole('ADMIN', 'ORGANIZER')")
    public ResponseEntity<EventResponse> publishEvent(@PathVariable Long eventId) {
        return ResponseEntity.ok().body(eventService.publishEvent(eventId));
    }

    @DeleteMapping("/{eventId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ORGANIZER')")
    public ResponseEntity<Void> deleteEvent(@PathVariable Long eventId) {
        eventService.deleteEvent(eventId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{eventId}/registrations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ORGANIZER')")
    public ResponseEntity<PageResponse<RegistrationResponse>> getEventRegistrations(@PathVariable Long eventId, @PageableDefault(size = 10, page = 0, direction = Sort.Direction.DESC, sort = "registeredAt") Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getEventRegistrations(eventId, pageable));
    }

    @PostMapping("/{eventId}/waitlist")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<WaitlistResponse> joinWaitlist(@PathVariable Long eventId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(waitlistService.joinWaitlist(eventId));
    }

    @DeleteMapping("/{eventId}/waitlist")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<WaitlistResponse> leaveWaitlist(@PathVariable Long eventId) {
        return ResponseEntity.ok().body(waitlistService.leaveWaitlist(eventId));
    }
}
