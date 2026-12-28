package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.requestDto.CreateEventRequest;
import com.project.Event.Registration.Platform.dto.requestDto.UpdateEventRequest;
import com.project.Event.Registration.Platform.dto.responseDto.*;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.mapper.EventMapper;
import com.project.Event.Registration.Platform.mapper.OrganizerMapper;
import com.project.Event.Registration.Platform.mapper.RegistrationMapper;
import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.repository.EventRepository;
import com.project.Event.Registration.Platform.repository.PaymentRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.repository.WaitlistRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class EventService {
    private final EventRepository eventRepository;
    private final EventAuthorizationService eventAuthorizationService;
    private final EventMapper eventMapper;
    private final SecurityUtils securityUtils;
    private final RegistrationRepository registrationRepository;
    private final RegistrationMapper registrationMapper;
    private final OrganizerMapper organizerMapper;
    private final WaitlistRepository waitlistRepository;
    private final PaymentRepository paymentRepository;

    @Transactional
    public EventResponse createEvent(CreateEventRequest request) {
        User creator = securityUtils.getCurrentUser();
        validateEventDates(request.startAt(), request.endAt(), request.registrationStartAt(), request.registrationEndAt());

        Event event = eventMapper.toEntity(request, creator);
        event.setStatus(EventStatus.DRAFT);
        event.setRegisteredCount(0);
        Event savedEvent = eventRepository.save(event);
        return eventMapper.toResponse(savedEvent);
    }

    @Transactional(readOnly = true)
    public PageResponse<EventResponse> getAllEvents(Pageable pageable) {
        Page<EventResponse> events = eventRepository.findAllEvents(pageable).map(eventMapper::toResponse);

        return PageResponse.from(events);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getOrganizerEvents() {
        User currentUser = securityUtils.getCurrentUser();

        if (!currentUser.getRole().equals(UserRole.ORGANIZER)) {
            ExceptionUtils.forbidden("Access denied. Only organizers can access this resource.", "ACCESS_DENIED");
        }

        List<Event> events = eventRepository.findAllByOrganizer(currentUser);
        return events.stream().map(event -> new EventMapper().toResponse(event)).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<OrganizerRegistrationResponse> getRegistrationForEvent(Long eventId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getRole() != UserRole.ORGANIZER) {
            ExceptionUtils.forbidden("Access denied. Only Organizers can access this resource.", "ACCESS_DENIED");
        }
        Event event = eventRepository.findByIdWithOrganizer(eventId).orElse(null);

        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        Page<OrganizerRegistrationResponse> registrations = registrationRepository
                .findAllByEventIdAndOrganizerId(eventId, currentUser.getId(), pageable)
                .map(registration -> organizerMapper
                        .toOrganizerRegistrationResponse(registration.getUser(), registration));

        return PageResponse.from(registrations);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrganizerWaitlistResponse> getWaitlistForEvent(Long eventId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getRole() != UserRole.ORGANIZER) {
            ExceptionUtils.forbidden("Access denied. Only Organizers can access this resource.", "ACCESS_DENIED");
        }
        Event event = eventRepository.findByIdWithOrganizer(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }
        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        Page<OrganizerWaitlistResponse> waitlist = waitlistRepository
                .findAllByEventIdAndOrganizerId(eventId, currentUser.getId(), pageable)
                .map(waitlistEntry -> organizerMapper.toOrganizerWaitlistResponse(waitlistEntry.getUser(), waitlistEntry));

        return PageResponse.from(waitlist);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrganizerPaymentsResponse> getPaymentsForEvent(Long eventId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getRole() != UserRole.ORGANIZER) {
            ExceptionUtils.forbidden("Access denied. Only Organizers can access this resource.", "ACCESS_DENIED");
        }

        Event event = eventRepository.findByIdWithOrganizer(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }
        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);
        Page<OrganizerPaymentsResponse> payments = paymentRepository
                .findAllByOrganizerIdAndEventId(eventId, currentUser.getId(), pageable)
                .map(payment -> organizerMapper
                        .toOrganizerWaitlistResponseForPayment(payment.getRegistration().getUser(), payment));

        return PageResponse.from(payments);
    }

    @Transactional(readOnly = true)
    public EventResponse getEventById(long eventId) {
        Event event = getEventByIdWithOrganizer(eventId);

        Optional<User> currentUser = eventAuthorizationService.getOptionalAuthenticatedUser();
        eventAuthorizationService.validateReadVisibility(event, currentUser);

        Registration registration = null;
        Waitlist waitlist = null;
        if (currentUser.isPresent()) {
            User user = currentUser.get();
            if (user.getRole().equals(UserRole.ATTENDEE)) {
                registration = registrationRepository.findByEventIdAndUserId(eventId, user.getId()).filter(r -> r.getStatus() != RegistrationStatus.CANCELLED && r.getStatus() != RegistrationStatus.EXPIRED).orElse(null);
                waitlist = waitlistRepository.findByEventIdAndUserId(eventId, user.getId()).filter(w -> w.getStatus() == WaitlistStatus.WAITING).orElse(null);

                return eventMapper.toResponse(event, registration, waitlist);
            }
        }
        return eventMapper.toResponse(event);
    }

    @Transactional
    public EventResponse updateEvent(Long eventId, UpdateEventRequest request) {
        Event event = getEventByIdWithOrganizer(eventId);
        User currentUser = securityUtils.getCurrentUser();

        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        if (event.isTerminal()) {
            ExceptionUtils.conflict("Cannot update an event in " + event.getStatus() + " status", "EVENT_IN_TERMINAL_STATE");
        }

        if (request.getVersion() != null && !request.getVersion().equals(event.getVersion())) {
            ExceptionUtils.conflict("Event has been modified by another request. Please refresh and try again.", "STALE_EVENT_VERSION");
        }

        validateNonNullProvidedFields(request);

        // 6. Enforce lifecycle-specific edit restrictions (PUBLISHED / ONGOING)
        validateLifecycleEditRules(event, request);

        // 7. Apply provided fields onto the entity
        applyUpdates(event, request);

        // 8. Revalidate merged cross-field rules (dates, capacity)
        validateMergedEventState(event, request);

        Event updatedEvent = eventRepository.save(event);
        return eventMapper.toResponse(updatedEvent);
    }

    @Transactional
    public EventResponse cancelEvent(Long eventId, String cancellationReason) {
        Event event = getEventByIdWithOrganizer(eventId);
        User currentUser = securityUtils.getCurrentUser();

        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        if (event.isTerminal()) {
            ExceptionUtils.conflict("Cannot cancel an event in " + event.getStatus() + " status", "EVENT_IN_TERMINAL_STATE");
        }

        if (event.getStatus() == EventStatus.CANCELLED) {
            return eventMapper.toResponse(event);
        }

        event.setStatus(EventStatus.CANCELLED);
        event.setCancellationReason(cancellationReason);
        event.setCancelledAt(Instant.now());

        Event cancelledEvent = eventRepository.save(event);
        return eventMapper.toResponse(cancelledEvent);
    }

    @Transactional
    public void deleteEvent(Long eventId) {
        User currentUser = securityUtils.getCurrentUser();
        Event event = getEventByIdWithOrganizer(eventId);

        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        if (event.getStatus() != EventStatus.DRAFT) {
            ExceptionUtils.conflict("Only DRAFT events can be deleted. Cancel published or active events instead.", "ONLY_DRAFT_DELETABLE");
        }
        event.setDeletedAt(Instant.now());
        event.setUpdatedAt(Instant.now());
        eventRepository.save(event);
    }

    @Transactional(readOnly = true)
    public PageResponse<RegistrationResponse> getEventRegistrations(Long eventId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        Event event = getEventByIdWithOrganizer(eventId);

        eventAuthorizationService.verifyCanAccessEvent(event, currentUser);

        if (eventAuthorizationService.authenticateOrganizerAccess(event, currentUser)) {
            ExceptionUtils.forbidden("Organizers can only view registrations for their own events", "ACCESS_DENIED");
        }

        Page<RegistrationResponse> registrations = registrationRepository.findAllByEventId(eventId, pageable).map(registrationMapper::toResponse);

        return PageResponse.from(registrations);
    }

    private Event getEventByIdWithOrganizer(Long eventId) {
        Event event = eventRepository.findByIdWithOrganizer(eventId).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        if (event.getDeletedAt() != null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }
        return event;
    }

    private void validateEventDates(Instant startAt, Instant endAt, Instant regStartAt, Instant regEndAt) {
        Instant now = Instant.now();

        if (!endAt.isAfter(startAt)) {
            ExceptionUtils.badRequest("Event end time must be after event start time", "INVALID_EVENT_DURATION");
        }
        if (!regEndAt.isAfter(regStartAt)) {
            ExceptionUtils.badRequest("Registration end must be after registration start", "INVALID_REGISTRATION_DURATION");
        }

        if (regEndAt.isAfter(endAt)) {
            ExceptionUtils.badRequest("Registration cannot close after the event ends", "INVALID_REGISTRATION_DEADLINE");
        }

        if (regStartAt.isBefore(now)) {
            ExceptionUtils.badRequest("Registration start time must be in the future", "INVALID_REGISTRATION_START_TIME");
        }
        if (regEndAt.isBefore(now)) {
            ExceptionUtils.badRequest("Registration end time must be in the future", "INVALID_REGISTRATION_START_TIME");
        }
        if (startAt.isBefore(now)) {
            ExceptionUtils.badRequest("Event Start time must be in the future", "INVALID_REGISTRATION_START_TIME");
        }
        if (endAt.isBefore(now)) {
            ExceptionUtils.badRequest("Event End time must be in the future", "INVALID_EVENT_END_TIME");
        }
    }

    private void validateNonNullProvidedFields(UpdateEventRequest req) {
        if (req.isTitleProvided() && (req.getTitle() == null || req.getTitle().isBlank())) {
            ExceptionUtils.badRequest("Title cannot be null or blank", "INVALID_TITLE");
        }
        if (req.isDescriptionProvided() && (req.getDescription() == null || req.getDescription().isBlank())) {
            ExceptionUtils.badRequest("Description cannot be null or blank", "INVALID_DESCRIPTION");
        }
        if (req.isCategoryProvided() && req.getCategory() == null) {
            ExceptionUtils.badRequest("Category cannot be null", "INVALID_CATEGORY");
        }
        if (req.isVenueProvided() && (req.getVenue() == null || req.getVenue().isBlank())) {
            ExceptionUtils.badRequest("Venue cannot be null or blank", "INVALID_VENUE");
        }
        if (req.isStartAtProvided() && req.getStartAt() == null) {
            ExceptionUtils.badRequest("Start time cannot be null", "INVALID_EVENT_START_TIME");
        }
        if (req.isEndAtProvided() && req.getEndAt() == null) {
            ExceptionUtils.badRequest("End time cannot be null", "INVALID_EVENT_END_TIME");
        }
        if (req.isRegistrationStartAtProvided() && req.getRegistrationStartAt() == null) {
            ExceptionUtils.badRequest("Registration start time cannot be null", "INVALID_REGISTRATION_START_TIME");
        }
        if (req.isRegistrationEndAtProvided() && req.getRegistrationEndAt() == null) {
            ExceptionUtils.badRequest("Registration end time cannot be null", "INVALID_REGISTRATION_END_TIME");
        }
        if (req.isMaxCapacityProvided() && req.getMaxCapacity() == null) {
            ExceptionUtils.badRequest("Max capacity cannot be null", "INVALID_CAPACITY");
        }
        if (req.isTicketPriceProvided() && req.getTicketPrice() == null) {
            ExceptionUtils.badRequest("Ticket price cannot be null", "INVALID_TICKET_PRICE");
        }
    }

    private void validateLifecycleEditRules(Event event, UpdateEventRequest req) {
        Instant now = Instant.now();

        if (event.getStatus() == EventStatus.ONGOING) {
            // Only description and venue can be updated while an event is live/ongoing
            if (req.isTitleProvided() || req.isCategoryProvided() || req.isStartAtProvided() || req.isRegistrationStartAtProvided() || req.isRegistrationEndAtProvided() || req.isTicketPriceProvided() || req.isMaxCapacityProvided()) {
                ExceptionUtils.conflict("Only description and venue can be modified while an event is ONGOING", "ONGOING_EVENT_EDIT_RESTRICTED");
            }
        }

        if (event.getStatus() == EventStatus.PUBLISHED) {
            boolean registrationStarted = !now.isBefore(event.getRegistrationStartAt());

            if (registrationStarted && req.isTicketPriceProvided() && req.getTicketPrice().compareTo(event.getTicketPrice()) != 0) {
                ExceptionUtils.conflict("Ticket price cannot be changed after registration has started", "PRICE_CHANGE_NOT_ALLOWED");
            }

            if (registrationStarted && req.isRegistrationStartAtProvided() && !req.getRegistrationStartAt().equals(event.getRegistrationStartAt())) {
                ExceptionUtils.conflict("Registration start time cannot be changed after registration has started", "REGISTRATION_START_LOCKED");
            }
        }
    }

    private void applyUpdates(Event event, UpdateEventRequest req) {
        if (req.isTitleProvided()) event.setTitle(req.getTitle());
        if (req.isDescriptionProvided()) event.setDescription(req.getDescription());
        if (req.isCategoryProvided()) event.setCategory(req.getCategory());
        if (req.isVenueProvided()) event.setVenue(req.getVenue());
        if (req.isStartAtProvided()) event.setStartAt(req.getStartAt());
        if (req.isEndAtProvided()) event.setEndAt(req.getEndAt());
        if (req.isRegistrationStartAtProvided()) event.setRegistrationStartAt(req.getRegistrationStartAt());
        if (req.isRegistrationEndAtProvided()) event.setRegistrationEndAt(req.getRegistrationEndAt());
        if (req.isMaxCapacityProvided()) event.setMaxCapacity(req.getMaxCapacity());
        if (req.isTicketPriceProvided()) event.setTicketPrice(req.getTicketPrice());
    }

    private void validateMergedEventState(Event event, UpdateEventRequest req) {
        Instant now = Instant.now();

        // Cross-field date ordering (strictly after / no later than)
        if (!event.getEndAt().isAfter(event.getStartAt())) {
            ExceptionUtils.badRequest("Event end time must be strictly after start time", "INVALID_EVENT_END_TIME");
        }
        if (!event.getRegistrationEndAt().isAfter(event.getRegistrationStartAt())) {
            ExceptionUtils.badRequest("Registration end time must be strictly after registration start time", "INVALID_REGISTRATION_END_TIME");
        }
        if (event.getRegistrationEndAt().isAfter(event.getStartAt())) {
            ExceptionUtils.badRequest("Registration end time cannot be after event start time", "INVALID_REGISTRATION_END_TIME");
        }

        // Future checks when dates are modified or event is still a DRAFT
        if (event.getStatus() == EventStatus.DRAFT || req.isStartAtProvided()) {
            if (!event.getStartAt().isAfter(now)) {
                ExceptionUtils.badRequest("Event start time must be in the future", "INVALID_EVENT_START_TIME");
            }
        }
        if (event.getStatus() == EventStatus.DRAFT || req.isRegistrationStartAtProvided()) {
            if (!event.getRegistrationStartAt().isAfter(now)) {
                ExceptionUtils.badRequest("Registration start time must be in the future", "INVALID_REGISTRATION_START_TIME");
            }
        }

        // Hook for future registration module: prevent shrinking capacity below active seats
        int activeOrConfirmedReservations = 0; // Replace with reservationRepository.countActiveByEventId(event.getId()) later
        if (event.getMaxCapacity() < activeOrConfirmedReservations) {
            ExceptionUtils.conflict("Max capacity cannot be less than existing reservations (" + activeOrConfirmedReservations + ")", "CAPACITY_BELOW_RESERVATIONS");
        }
    }
}
