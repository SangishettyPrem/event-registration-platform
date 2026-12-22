package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.EventResponse;
import com.project.Event.Registration.Platform.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/organizer")
public class OrganizerController {
    private final EventService eventService;

    @GetMapping("/events")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<EventResponse>> getOrganizerEvents() {
        return ResponseEntity.ok().body(eventService.getOrganizerEvents());
    }
}
