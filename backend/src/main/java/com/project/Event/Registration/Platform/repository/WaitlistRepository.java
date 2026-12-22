package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Waitlist;
import com.project.Event.Registration.Platform.model.WaitlistStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WaitlistRepository extends JpaRepository<Waitlist, Long> {

    @EntityGraph(attributePaths = {"event", "user"})
    Optional<Waitlist> findFirstByEventIdAndStatusOrderByCreatedAtAsc(Long eventId, WaitlistStatus status);

    Optional<Waitlist> findByEventIdAndUserId(Long eventId, Long userId);

    @EntityGraph(attributePaths = {"event"})
    Page<Waitlist> findByUserIdAndStatus(Long userId, WaitlistStatus status, Pageable pageable);
}
