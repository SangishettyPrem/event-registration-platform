    package com.project.Event.Registration.Platform.mapper;

    import com.project.Event.Registration.Platform.dto.responseDto.WaitlistResponse;
    import com.project.Event.Registration.Platform.model.Waitlist;
    import org.springframework.stereotype.Component;

    @Component
    public class WaitlistMapper {
        public WaitlistResponse toResponse(Waitlist waitlist) {
            return new WaitlistResponse(
                    waitlist.getId(),
                    new WaitlistResponse.EventSummary(
                            waitlist.getEvent().getId(),
                            waitlist.getEvent().getTitle(),
                            waitlist.getEvent().getDescription()
                    ),
                    waitlist.getStatus(),
                    waitlist.getCreatedAt()
            );
        }
    }
