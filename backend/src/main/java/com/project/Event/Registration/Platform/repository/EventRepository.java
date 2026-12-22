package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.Event;
import com.project.Event.Registration.Platform.model.EventStatus;
import com.project.Event.Registration.Platform.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    @Query("SELECT e FROM Event e WHERE e.id = :eventId AND e.deletedAt IS NULL")
    Optional<Event> findEventById(@Param("eventId") Long eventId);

    @Query("SELECT e FROM Event e WHERE e.deletedAt IS NULL AND e.status IN (EventStatus.PUBLISHED, EventStatus.ONGOING, EventStatus.COMPLETED)")
    Page<Event> findAllEvents(Pageable pageable);

    @Query("SELECT e FROM Event e JOIN FETCH e.organizer WHERE e.id = :id AND e.deletedAt IS NULL")
    Optional<Event> findByIdWithOrganizer(@Param("id") Long id);

    @Query("SELECT e FROM Event e JOIN FETCH e.organizer WHERE e.organizer = :organizer AND e.deletedAt IS NULL")
    List<Event> findAllByOrganizer(User organizer);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
                        UPDATE Event e
                        SET e.status = :publishedStatus,
                            e.version = e.version + 1,
                            e.publishedAt = :now,
                            e.updatedAt = :now
                        WHERE e.status = :draftStatus
                             AND e.deletedAt IS NULL
                             AND e.registrationStartAt <= :now
                             AND e.registrationEndAt > :now
            """)
    int markEventsPublished(@Param("draftStatus") EventStatus draftStatus, @Param("publishedStatus") EventStatus publishedStatus, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Event e
            SET e.status = :ongoingStatus,
                e.version = e.version + 1,
                e.updatedAt = :now
            WHERE e.status = :publishedStatus
                 AND e.deletedAt IS NULL
                 AND e.startAt <= :now
                 AND e.endAt > :now
            """)
    int markEventsOngoing(@Param("publishedStatus") EventStatus publishedStatus, @Param("ongoingStatus") EventStatus ongoingStatus, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Event e
            SET e.status = :completedStatus,
                e.version = e.version + 1,
                e.updatedAt = :now
            WHERE e.status IN (:publishedStatus, :ongoingStatus)
              AND e.deletedAt IS NULL
              AND e.endAt <= :now
            """)
    int markEventsCompleted(@Param("publishedStatus") EventStatus publishedStatus, @Param("ongoingStatus") EventStatus ongoingStatus, @Param("completedStatus") EventStatus completedStatus, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
                UPDATE Event e
                SET e.registeredCount = e.registeredCount + 1,
                    e.version = e.version + 1
                WHERE e.id = :eventId
                    AND e.status = :publishedStatus
                    AND e.deletedAt IS NULL
                    AND e.registeredCount < e.maxCapacity
            """)
    int incrementRegisteredCountIfAvailable(@Param("eventId") Long eventId, @Param("publishedStatus") EventStatus publishedStatus);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Event e
            SET e.registeredCount = e.registeredCount - 1,
                e.version = e.version + 1
            WHERE e.id = :eventId
              AND e.registeredCount > 0
            """)
    int decrementRegisteredCount(@Param("eventId") Long eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :eventId AND e.deletedAt IS NULL")
    Optional<Event> findByIdForUpdate(@Param("eventId") Long eventId);
}
