package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.EventResponse;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerApplicationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.model.OrganizerApplicationStatus;
import com.project.Event.Registration.Platform.service.EventService;
import com.project.Event.Registration.Platform.service.OrganizerApplicationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@RequestMapping("/api/admin")
@RestController
public class AdminController {
    private final EventService eventService;
    private final OrganizerApplicationService organizerApplicationService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<EventResponse>> getAllEvents(@PageableDefault(size = 10, page = 0, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok().body(eventService.getAllEvents(pageable));
    }

    // Organizer Applications
    @GetMapping("/organizer-applications")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<OrganizerApplicationResponse>> getAllOrganizerApplications(@RequestParam(required = false) OrganizerApplicationStatus status, @PageableDefault(size = 10, page = 0) Pageable pageable) {
        return ResponseEntity.ok().body(organizerApplicationService.getAllOrganizerApplications(status, pageable));
    }

    @PatchMapping("/organizer-applications/{applicationId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<OrganizerApplicationResponse> approveOrganizerApplication(@PathVariable Long applicationId) {
        return ResponseEntity.ok().body(organizerApplicationService.approveOrganizerApplication(applicationId));
    }

    @PatchMapping("/organizer-applications/{applicationId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<OrganizerApplicationResponse> rejectOrganizerApplication(@Valid @RequestBody RejectRequest request, @PathVariable Long applicationId) {
        String rejectionReason = request.rejectionReason();
        return ResponseEntity.ok().body(organizerApplicationService.rejectOrganizerApplication(rejectionReason, applicationId));
    }

    public record RejectRequest(@NotBlank(message = "Rejection reason is required") String rejectionReason) {
    }
}
