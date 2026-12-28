package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.RegistrationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.WaitlistResponse;
import com.project.Event.Registration.Platform.service.RegistrationService;
import com.project.Event.Registration.Platform.service.WaitlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/registrations")
@RequiredArgsConstructor
public class RegistrationController {
    private final RegistrationService registrationService;
    private final WaitlistService waitlistService;

    @PostMapping("/{eventId}/register")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<RegistrationResponse> registerForEvent(@PathVariable Long eventId) {
        return ResponseEntity.ok().body(registrationService.registerForEvent(eventId));
    }

    @DeleteMapping("/{eventId}/cancel")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<RegistrationResponse> cancelRegistration(@PathVariable Long eventId) {
        return ResponseEntity.ok().body(registrationService.cancelRegistration(eventId));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<PageResponse<RegistrationResponse>> getMyRegistration(@PageableDefault(size = 10, page = 0, sort = "registeredAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok().body(registrationService.getMyRegistrations(pageable));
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
