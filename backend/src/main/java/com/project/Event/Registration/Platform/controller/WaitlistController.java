package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.WaitlistResponse;
import com.project.Event.Registration.Platform.service.WaitlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/waitlist")
public class WaitlistController {
    private final WaitlistService waitlistService;

    @GetMapping("/me")
    @PreAuthorize("hasRole('ATTENDEE')")
    public ResponseEntity<PageResponse<WaitlistResponse>> getMyWaitlist(@PageableDefault(size = 10, page = 0, direction = Sort.Direction.DESC, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok().body(waitlistService.getMyWaitlist(pageable));
    }
}
