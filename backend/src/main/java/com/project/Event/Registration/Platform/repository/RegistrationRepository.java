package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Registration;
import com.project.Event.Registration.Platform.model.RegistrationStatus;
import jakarta.persistence.LockModeType;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    @Query("""
            SELECT r FROM Registration r
                        JOIN FETCH r.event e
                        JOIN FETCH r.user u
                        WHERE r.id = :registrationId
            """)
    @NullMarked
    Optional<Registration> findById(@Param("registrationId") Long registrationId);

    Optional<Registration> findByEventIdAndUserId(Long eventId, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT r FROM Registration r
            WHERE r.event.id = :eventId
            AND r.user.id = :userId
            """)
    Optional<Registration> findByEventIdAndUserIdForUpdate(@Param("eventId") Long eventId, @Param("userId") Long userId);

    @EntityGraph(attributePaths = {"event"})
    Page<Registration> findAllByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    Page<Registration> findAllByEventId(Long eventId, Pageable pageable);

    @Query("SELECT r FROM Registration r WHERE r.event.id = :eventId AND r.event.organizer.id = :organizerId")
    @EntityGraph(attributePaths = {"user", "event"})
    Page<Registration> findAllByEventIdAndOrganizerId(@Param("eventId") Long eventId, @Param("organizerId") Long organizerId, Pageable pageable);

    @Query("""
            SELECT r.id FROM Registration r
            WHERE r.status = :status
              AND r.expiresAt <= :now
            """)
    List<Long> findExpiredRegistrationIds(@Param("status") RegistrationStatus status, @Param("now") Instant now);
}
