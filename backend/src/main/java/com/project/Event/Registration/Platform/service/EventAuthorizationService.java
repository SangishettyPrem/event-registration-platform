package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.EventStatus;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.model.UserRole;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class EventAuthorizationService {
    private final SecurityUtils securityUtils;
    private final UserRepository userRepository;

    public Optional<User> getOptionalAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        try {
            if (authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken) {
                return Optional.empty();
            }
            Long userId = securityUtils.getCurrentUserId();
            return userRepository.findById(userId);
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    public void validateReadVisibility(Event event, Optional<User> currentUser) {
        EventStatus status = event.getStatus();
        User user = currentUser.orElse(null);

        // Publicly visible events
        if (status == EventStatus.PUBLISHED || status == EventStatus.ONGOING || status == EventStatus.COMPLETED) {
            return;
        }

        if (status == EventStatus.DRAFT || status == EventStatus.CANCELLED) {
            if (user == null) {
                ExceptionUtils.forbidden("User is not authenticated", "USER_NOT_AUTHENTICATED");
            }

            if (user.getRole() == UserRole.ADMIN) {
                return;
            }

            if (user.getRole().equals(UserRole.ORGANIZER) && !event.getOrganizer().getId().equals(user.getId())) {
                ExceptionUtils.forbidden("You do not have permission to view this event", "UNAUTHORIZED_EVENT_ACCESS");
            }
        }
    }

    public void verifyCanAccessEvent(Event event, User currentUser) {
        boolean isAdmin = currentUser.getRole() == UserRole.ADMIN;
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());

        if (!isAdmin && !isOwner) {
            ExceptionUtils.forbidden("You do not have permission to modify this event", "UNAUTHORIZED_EVENT_MODIFICATION");
        }
    }

    public boolean authenticateOrganizerAccess(Event event, User currentUser) {
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isOrganizer = currentUser.getRole().equals(UserRole.ORGANIZER);
        if (!isOwner || !isOrganizer) {
            ExceptionUtils.forbidden("You do not have permission to access this event's registrations", "UNAUTHORIZED_EVENT_ACCESS");
        }
        return true;
    }
}
