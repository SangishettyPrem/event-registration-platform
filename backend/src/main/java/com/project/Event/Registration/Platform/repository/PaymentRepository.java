package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Payment;
import com.project.Event.Registration.Platform.model.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByProviderOrderId(String providerOrderId);

    Optional<Payment> findFirstByRegistrationIdOrderByCreatedAtDesc(Long registrationId);

    Page<Payment> findAllByUserId(Long userID, Pageable pageable);

    Optional<Payment> findByRegistrationIdAndStatus(Long registrationId, PaymentStatus status);
}
