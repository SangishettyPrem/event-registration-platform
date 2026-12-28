package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.*;
import com.project.Event.Registration.Platform.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/organizer")
@PreAuthorize("hasRole('ORGANIZER')")
public class OrganizerController {
    private final EventService eventService;

    @GetMapping("/events")
    public ResponseEntity<List<EventResponse>> getOrganizerEvents() {
        return ResponseEntity.ok().body(eventService.getOrganizerEvents());
    }

    @GetMapping("/events/{eventId}/registrations")
    public ResponseEntity<PageResponse<OrganizerRegistrationResponse>> getRegistrationsForEvent(@PathVariable Long eventId, @PageableDefault(size = 10, page = 0) Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getRegistrationForEvent(eventId, pageable));
    }

    @GetMapping("/events/{eventId}/waitlist")
    public ResponseEntity<PageResponse<OrganizerWaitlistResponse>> getWaitlistForEvent(@PathVariable Long eventId, @PageableDefault(size = 10, page = 0) Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getWaitlistForEvent(eventId, pageable));
    }

    @GetMapping("/events/{eventId}/payments")
    public ResponseEntity<PageResponse<OrganizerPaymentsResponse>> getPaymentsForEvent(@PathVariable Long eventId, @PageableDefault(size = 10, page = 0) Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getPaymentsForEvent(eventId, pageable));
    }
}
