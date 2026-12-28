package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Payment;
import com.project.Event.Registration.Platform.model.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @EntityGraph(attributePaths = {"registration"})
    @Query("SELECT p FROM Payment p WHERE p.providerOrderId = :providerOrderId")
    Optional<Payment> findByProviderOrderId(@Param("providerOrderId") String providerOrderId);

    Page<Payment> findAllByUserId(Long userID, Pageable pageable);

    @EntityGraph(attributePaths = {"registration"})
    @Query("SELECT p FROM Payment p WHERE p.registration.event.id = :eventId AND p.registration.event.organizer.id = :organizerId")
    Page<Payment> findAllByOrganizerIdAndEventId(@Param("eventId") Long eventId, @Param("organizerId") Long organizerId, Pageable pageable);

    Optional<Payment> findByRegistrationIdAndStatus(Long registrationId, PaymentStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.providerOrderId = :providerOrderId")
    Optional<Payment> findByProviderOrderIdForUpdate(@Param("providerOrderId") String providerOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.providerPaymentId = :providerPaymentId")
    Optional<Payment> findByProviderPaymentIdForUpdate(@Param("providerPaymentId") String providerPaymentId);

    Optional<Payment> findTopByRegistrationIdOrderByCreatedAtDesc(Long registrationId);
}
