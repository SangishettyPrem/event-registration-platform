package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.dto.responseDto.InitiateOrderResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.model.*;
import com.project.Event.Registration.Platform.repository.PaymentRepository;
import com.project.Event.Registration.Platform.repository.RegistrationRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentSettlementService {

    private final RazorpayPaymentGateway gateway;
    private final RazorpayProperties properties;
    private final PaymentRepository paymentRepository;
    private final RegistrationRepository registrationRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public InitiateOrderResponse initiate(Long registrationId) {
        User currentUser = securityUtils.getCurrentUser();
        Registration registration = registrationRepository
                .findById(registrationId)
                .orElse(null);
        if (registration == null) {
            ExceptionUtils.notFound("Registration not found with id: " + registrationId, "REGISTRATION_NOT_FOUND");
        }

        if (!registration.getUser().getId().equals(currentUser.getId())) {
            ExceptionUtils.forbidden("You are not authorized to initiate payment for this registration", "UNAUTHORIZED_PAYMENT_INITIATION");
        }

        if (!registration.getStatus().equals(RegistrationStatus.PENDING_PAYMENT)) {
            ExceptionUtils.conflict("Payment can only be initiated for registrations with status PENDING_PAYMENT", "INVALID_REGISTRATION_STATUS");
        }

        if (registration.getExpiresAt() != null && Instant.now().isAfter(registration.getExpiresAt())) {
            ExceptionUtils.conflict("Payment hold has expired", "PAYMENT_HOLD_EXPIRED");
        }

        Optional<Payment> existing = paymentRepository.findTopByRegistrationIdOrderByCreatedAtDesc(registrationId);

        if (existing.isPresent() &&
                existing.get().getStatus().equals(PaymentStatus.INITIATED) &&
                existing.get().getProviderOrderId() != null) {
            Payment p = existing.get();

            return new InitiateOrderResponse(
                    p.getProviderOrderId(),
                    p.getAmount().movePointRight(2).longValueExact(),
                    p.getCurrency(),
                    properties.keyId(),
                    registration.getId()
            );
        }
        RazorpayPaymentGateway.CreatedOrder order = gateway.createOrder(registrationId,
                registration.getEvent().getTicketPrice(),
                "INR"
        );
        Payment payment = Payment.initiated(registration,
                PaymentProvider.RAZORPAY,
                order.providerOrderId(),
                registration.getEvent().getTicketPrice(),
                "INR");

        paymentRepository.save(payment);

        return new InitiateOrderResponse(
                order.providerOrderId(),
                order.amountPaise(),
                order.currency(),
                order.keyId(),
                registration.getId()
        );
    }

    @Transactional
    public void markPaymentFailedIdempotent(String orderId, String paymentId) {
        paymentRepository.findByProviderOrderIdForUpdate(orderId).ifPresent(p -> {
            if (p.getStatus() == PaymentStatus.SUCCEEDED || p.getStatus() == PaymentStatus.REFUNDED) return;
            if (paymentId != null && !paymentId.isBlank()) p.setProviderPaymentId(paymentId);
            p.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(p);
        });
    }

    @Transactional
    public void markRefundEventIdempotent(String paymentId, String refundId, RefundStatus status) {
        paymentRepository.findByProviderPaymentIdForUpdate(paymentId).ifPresent(p -> {
            if (refundId != null && !refundId.isBlank()) {
                p.setRefundId(refundId);
            }
            p.setRefundStatus(status);
            paymentRepository.save(p);
        });
    }

    @Transactional
    public void markPaymentSucceededIdempotent(String providerOrderId, String providerPaymentId) {
        Payment payment = paymentRepository
                .findByProviderOrderId(providerOrderId)
                .orElse(null);

        if (payment == null) {
            ExceptionUtils.notFound("Payment not found for order: " + providerOrderId, "payment.not.found");
        }
        if (payment.getStatus() == PaymentStatus.SUCCEEDED) {
            return;
        }

        payment.setProviderPaymentId(providerPaymentId);
        payment.setStatus(PaymentStatus.SUCCEEDED);
        paymentRepository.save(payment);

        Registration registration = payment.getRegistration();
        if (registration != null && registration.getStatus() == RegistrationStatus.PENDING_PAYMENT) {
            Instant expiresAt = registration.getExpiresAt();
            if (expiresAt == null || Instant.now().isBefore(expiresAt)) {
                registration.setStatus(RegistrationStatus.CONFIRMED);
                registrationRepository.save(registration);
            }
        }
    }
}