package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Waitlist;
import com.project.Event.Registration.Platform.model.WaitlistStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WaitlistRepository extends JpaRepository<Waitlist, Long> {

    @EntityGraph(attributePaths = {"event", "user"})
    Optional<Waitlist> findFirstByEventIdAndStatusOrderByCreatedAtAsc(Long eventId, WaitlistStatus status);

    Optional<Waitlist> findByEventIdAndUserId(Long eventId, Long userId);

    @Query("SELECT w FROM Waitlist w WHERE w.event.id = :eventId AND w.event.organizer.id = :organizerId")
    @EntityGraph(attributePaths = {"event", "user"})
    Page<Waitlist> findAllByEventIdAndOrganizerId(@Param("eventId") Long eventId, @Param("organizerId") Long organizerId, Pageable pageable);

    @EntityGraph(attributePaths = {"event"})
    Page<Waitlist> findByUserIdAndStatus(Long userId, WaitlistStatus status, Pageable pageable);
}
