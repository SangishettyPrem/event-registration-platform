package com.project.Event.Registration.Platform.scheduler;

import com.project.Event.Registration.Platform.model.EventStatus;
import com.project.Event.Registration.Platform.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
@Slf4j
public class EventLifecycleScheduler {
    private final EventRepository eventRepository;

    @Scheduled(fixedDelayString = "${app.scheduler.event.lifecycle-delay-ms:60000}")
    @Transactional
    public void updateEventLifeCycles() {
        Instant now = Instant.now();

        int publishedCount = eventRepository.markEventsPublished(
                EventStatus.DRAFT,
                EventStatus.PUBLISHED,
                now
        );

        int ongoingCount = eventRepository.markEventsOngoing(
                EventStatus.PUBLISHED,
                EventStatus.ONGOING,
                now
        );

        int completedCount = eventRepository.markEventsCompleted(
                EventStatus.PUBLISHED,
                EventStatus.ONGOING,
                EventStatus.COMPLETED,
                now
        );

        if (publishedCount > 0 || ongoingCount > 0 || completedCount > 0) {
            log.info("Lifecycle update: {} marked PUBLISHED, {} marked ONGOING, {} marked COMPLETED",
                    publishedCount, ongoingCount, completedCount);
        }
    }
}
