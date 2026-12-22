package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.WaitlistResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.mapper.WaitlistMapper;
import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.repository.EventRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.repository.WaitlistRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class WaitlistService {
    private final WaitlistRepository waitlistRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final SecurityUtils securityUtils;
    private final RegistrationAuthorizationService registrationAuthorizationService;
    private final WaitlistMapper waitlistMapper;

    @Transactional
    public WaitlistResponse joinWaitlist(Long eventId) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.getRole().equals(UserRole.ATTENDEE)) {
            ExceptionUtils.forbidden("Only attendees can join the waitlist.", "WAITLIST_FORBIDDEN");
        }
        Event event = eventRepository.findEventById(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }
        registrationAuthorizationService.validateRegistrationEligibility(event);

        if (event.getRegisteredCount() < event.getMaxCapacity()) {
            ExceptionUtils.conflict("Event has available spots. Please register directly instead of joining the waitlist.", "WAITLIST_NOT_NEEDED");
        }

        registrationRepository.findByEventIdAndUserId(eventId, currentUser.getId()).ifPresent(reg -> {
            if (reg.getStatus().equals(RegistrationStatus.CONFIRMED)) {
                ExceptionUtils.conflict("User is already registered for this event", "ALREADY_REGISTERED");
            }
        });

        Waitlist waitlist = waitlistRepository.findByEventIdAndUserId(eventId, currentUser.getId()).orElse(null);
        if (waitlist == null) {
            Waitlist newWaitlist = new Waitlist();
            newWaitlist.setUser(currentUser);
            newWaitlist.setEvent(event);
            newWaitlist.setStatus(WaitlistStatus.WAITING);
            newWaitlist.setCreatedAt(Instant.now());
            waitlistRepository.save(newWaitlist);

            return waitlistMapper.toResponse(newWaitlist);
        } else {
            if (waitlist.getStatus().equals(WaitlistStatus.WAITING)) {
                ExceptionUtils.conflict("User is already on the waitlist for this event", "ALREADY_ON_WAITLIST");
            }
            waitlist.setStatus(WaitlistStatus.WAITING);
            waitlist.setCreatedAt(Instant.now());
            waitlist.setCancelledAt(null);
            waitlist.setPromotedAt(null);
            waitlistRepository.save(waitlist);

            return waitlistMapper.toResponse(waitlist);
        }
    }

    @Transactional
    public WaitlistResponse leaveWaitlist(Long eventId) {
        User currentUser = securityUtils.getCurrentUser();
        Event event = eventRepository.findEventById(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        registrationAuthorizationService.validateRegistrationCancelEligibility(event);

        Waitlist waitlist = waitlistRepository.findByEventIdAndUserId(eventId, currentUser.getId()).orElse(null);
        if (waitlist == null) {
            ExceptionUtils.notFound("Waitlist entry not found", "WAITLIST_ENTRY_NOT_FOUND");
        }
        if (waitlist.getStatus() == WaitlistStatus.CANCELLED) {
            ExceptionUtils.conflict("Waitlist entry is already cancelled", "WAITLIST_ALREADY_CANCELLED");
        }
        if (waitlist.getStatus().equals(WaitlistStatus.PROMOTED)) {
            ExceptionUtils.conflict("User has been promoted from the waitlist and should register for the event", "PROMOTED_FROM_WAITLIST");
        }
        waitlist.setStatus(WaitlistStatus.CANCELLED);
        waitlist.setCancelledAt(Instant.now());
        waitlistRepository.save(waitlist);

        return waitlistMapper.toResponse(waitlist);
    }

    @Transactional(readOnly = true)
    public PageResponse<WaitlistResponse> getMyWaitlist(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();

        Page<WaitlistResponse> waitlistResponses = waitlistRepository
                .findByUserIdAndStatus(currentUser.getId(), WaitlistStatus.WAITING, pageable)
                .map(waitlistMapper::toResponse);

        return PageResponse.from(waitlistResponses);
    }
}
