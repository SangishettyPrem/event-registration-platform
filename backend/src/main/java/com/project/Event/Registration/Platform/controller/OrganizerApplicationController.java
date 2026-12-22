package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.requestDto.OrganizerApplicationRequest;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerApplicationResponse;
import com.project.Event.Registration.Platform.service.OrganizerApplicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/organizer-applications")
@RequiredArgsConstructor

public class OrganizerApplicationController {
    private final OrganizerApplicationService organizerApplicationService;

    @PostMapping
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<OrganizerApplicationResponse> organizerApplication(@Valid @RequestBody OrganizerApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED.value()).body(organizerApplicationService.organizerApplication(request));
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('ATTENDEE', 'ORGANIZER')")
    public ResponseEntity<OrganizerApplicationResponse> checkApplicationStatus() {
        return ResponseEntity.ok(organizerApplicationService.checkApplicationStatus());
    }
}
