package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.dto.requestDto.MockWebhookEvent;
import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentInitiateResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.mapper.PaymentMapper;
import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.repository.EventRepository;
import com.project.Event.Registration.Platform.repository.PaymentRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.repository.WaitlistRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import com.project.Event.Registration.Platform.service.RegistrationAuthorizationService;
import com.project.Event.Registration.Platform.service.ReservationExpiryPolicy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    private final SecurityUtils securityUtils;
    private final RegistrationRepository registrationRepository;
    private final PaymentGateway paymentGateway;
    private final PaymentRepository paymentRepository;
    private final ObjectMapper objectMapper;
    private final EventRepository eventRepository;
    private final PaymentMapper paymentMapper;
    private final RegistrationAuthorizationService registrationAuthorizationService;
    private final WaitlistRepository waitlistRepository;
    private final ReservationExpiryPolicy reservationExpiryPolicy;

    @Transactional
    public PaymentInitiateResponse initiatePayment(Long registrationId) {
        User currentUser = securityUtils.getCurrentUser();

        Registration registration = registrationRepository.findById(registrationId).orElse(null);
        if (registration == null) {
            ExceptionUtils.notFound("Registration not found", "REGISTRATION_NOT_FOUND");
        }

        if (!registration.getUser().getId().equals(currentUser.getId())) {
            ExceptionUtils.unauthorized("You are not authorized to initiate payment for this registration", "UNAUTHORIZED_PAYMENT_INITIATION");
        }

        if (registration.getStatus() != RegistrationStatus.PENDING_PAYMENT) {
            ExceptionUtils.conflict("Registration is not pending payment", "PAYMENT_NOT_REQUIRED");
        }

        if (registration.getExpiresAt() == null || !Instant.now().isBefore(registration.getExpiresAt())) {
            ExceptionUtils.conflict("Seat reservation has expired", "RESERVATION_EXPIRED");
        }

        Event event = registration.getEvent();

        String currency = "INR";
        GatewayOrderResponse order = paymentGateway
                .createOrder(event.getTicketPrice(), currency, registration.getId());

        Payment payment = new Payment();
        payment.setRegistration(registration);
        payment.setUser(currentUser);
        payment.setAmount(event.getTicketPrice());
        payment.setCurrency(currency);
        payment.setProvider(paymentGateway.getProvider());
        payment.setProviderOrderId(order.providerOrderId());
        payment.setStatus(PaymentStatus.INITIATED);
        paymentRepository.save(payment);

        return new PaymentInitiateResponse(
                payment.getId(),
                registration.getId(),
                order.providerOrderId(),
                order.checkoutUrl(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getProvider(),
                payment.getStatus(),
                registration.getExpiresAt()
        );
    }

    @Transactional
    public void processWebhook(byte[] rawPayload, String signature) {
        if (!paymentGateway.verifyWebhookSignature(rawPayload, signature)) {
            ExceptionUtils.unauthorized("Invalid webhook signature", "INVALID_WEBHOOK_SIGNATURE");
        }

        MockWebhookEvent webhookEvent;
        try {
            webhookEvent = objectMapper.readValue(rawPayload, MockWebhookEvent.class);
        } catch (Exception e) {
            ExceptionUtils.badRequest("Invalid webhook payload", "INVALID_WEBHOOK_PAYLOAD");
            return;
        }

        Payment payment = paymentRepository.findByProviderOrderId(webhookEvent.providerOrderId()).orElse(null);
        if (payment == null) {
            ExceptionUtils.notFound("Payment order not found", "PAYMENT_NOT_FOUND");
        }

        if (payment.getStatus() == PaymentStatus.SUCCEEDED || payment.getStatus() == PaymentStatus.REFUNDED) {
            log.info("Ignoring duplicate webhook for already-settled orderId={}", payment.getProviderOrderId());
            return;
        }

        Registration registration = payment.getRegistration();
        eventRepository.findByIdForUpdate(registration.getEvent().getId());

        if ("payment.succeeded".equals(webhookEvent.eventType())) {
            payment.setProviderPaymentId(webhookEvent.providerPaymentId());

            if (registration.getStatus() == RegistrationStatus.PENDING_PAYMENT) {
                payment.setStatus(PaymentStatus.SUCCEEDED);
                registration.setStatus(RegistrationStatus.CONFIRMED);
                registration.setExpiresAt(null);
                registrationRepository.save(registration);
            } else {
                // Late webhook: seat already expired or cancelled -> auto-refund
                log.warn("Late payment received for registrationId={} (status={}). Triggering refund.",
                        registration.getId(), registration.getStatus());
                paymentGateway.refund(webhookEvent.providerPaymentId(), payment.getAmount());
                payment.setStatus(PaymentStatus.REFUNDED);
            }
            paymentRepository.save(payment);

        } else if ("payment.failed".equals(webhookEvent.eventType())) {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> getMyPayments(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        Page<PaymentResponse> page = paymentRepository
                .findAllByUserId(currentUser.getId(), pageable)
                .map(paymentMapper::toResponse);
        return PageResponse.from(page);
    }

    @Transactional
    public PaymentResponse refundPayment(Long paymentId) {
        User currentUser = securityUtils.getCurrentUser();
        Instant now = Instant.now();

        Payment payment = paymentRepository.findById(paymentId).orElse(null);
        if (payment == null) {
            ExceptionUtils.notFound("Payment not found", "PAYMENT_NOT_FOUND");
        }
        boolean isAdmin = currentUser.getRole().equals(UserRole.ADMIN);

        if (!isAdmin && !payment.getUser().getId().equals(currentUser.getId())) {
            ExceptionUtils.notFound("You are not authorized to refund this payment", "UNAUTHORIZED_REFUND");
        }

        if (payment.getStatus().equals(PaymentStatus.REFUNDED)) {
            ExceptionUtils.conflict("Payment has already been refunded", "PAYMENT_ALREADY_REFUNDED");
        }

        if (payment.getStatus() != PaymentStatus.SUCCEEDED) {
            ExceptionUtils.conflict("Only succeeded payments can be refunded", "PAYMENT_NOT_REFUNDABLE");
        }

        Registration registration = payment.getRegistration();

        Event event = eventRepository.findByIdForUpdate(registration.getEvent().getId()).orElse(null);
        if (event == null) {
            ExceptionUtils.notFound("Event not found", "EVENT_NOT_FOUND");
        }

        // Attendees must follow the event's cancellation window; Admins can override
        if (!isAdmin) {
            registrationAuthorizationService.validateRegistrationCancelEligibility(event);
        }

        paymentGateway.refund(payment.getProviderPaymentId(), payment.getAmount());
        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment);

        if (registration.getStatus() == RegistrationStatus.CONFIRMED) {
            registration.setStatus(RegistrationStatus.CANCELLED);
            registration.setCancelledAt(now);
            registration.setExpiresAt(null);
            registrationRepository.save(registration);

            releaseSeatOrPromoteWaitlist(event, registration.getUser().getId(), now);
        }

        return paymentMapper.toResponse(payment);
    }

    private void releaseSeatOrPromoteWaitlist(Event event, Long cancelledUserId, Instant now) {
        waitlistRepository.findByEventIdAndUserId(event.getId(), cancelledUserId).ifPresent(entry -> {
            if (entry.getStatus() != WaitlistStatus.CANCELLED) {
                entry.setStatus(WaitlistStatus.CANCELLED);
                entry.setCancelledAt(now);
                waitlistRepository.save(entry);
            }
        });

        Waitlist nextInLine = waitlistRepository.findFirstByEventIdAndStatusOrderByCreatedAtAsc(event.getId(), WaitlistStatus.WAITING).orElse(null);

        if (nextInLine == null) {
            if (event.getRegisteredCount() > 0) {
                event.setRegisteredCount(event.getRegisteredCount() - 1);
            }
            return;
        }

        nextInLine.setStatus(WaitlistStatus.PROMOTED);
        nextInLine.setPromotedAt(now);
        nextInLine.setCancelledAt(null);
        waitlistRepository.save(nextInLine);

        Registration promotedReg = registrationRepository
                .findByEventIdAndUserId(event.getId(), nextInLine.getUser().getId())
                .orElseGet(() -> {
                    Registration reg = new Registration();
                    reg.setUser(nextInLine.getUser());
                    reg.setEvent(event);
                    return reg;
                });

        boolean isPaid = Registration.isPaidEvent(event.getTicketPrice());
        promotedReg.setStatus(isPaid ? RegistrationStatus.PENDING_PAYMENT : RegistrationStatus.CONFIRMED);
        promotedReg.setExpiresAt(isPaid ? reservationExpiryPolicy.calculateWaitlistExpiry(event, now) : null);
        promotedReg.setRegisteredAt(now);
        promotedReg.setCancelledAt(null);
        registrationRepository.save(promotedReg);
    }

    @Transactional
    public void refundForRegistration(Long registrationId) {
        Payment payment = paymentRepository.findByRegistrationIdAndStatus(registrationId, PaymentStatus.SUCCEEDED).orElse(null);

        if (payment == null) {
            return;
        }

        paymentGateway.refund(payment.getProviderPaymentId(), payment.getAmount());
        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment);
    }
}
