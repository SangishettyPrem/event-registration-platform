package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.requestDto.OrganizerApplicationRequest;
import com.project.Event.Registration.Platform.dto.responseDto.OrganizerApplicationResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.exception.ExceptionUtils;
import com.project.Event.Registration.Platform.mapper.OrganizerApplicationMapper;
import com.project.Event.Registration.Platform.model.OrganizerApplication;
import com.project.Event.Registration.Platform.model.OrganizerApplicationStatus;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.model.UserRole;
import com.project.Event.Registration.Platform.repository.OrganizerApplicationRepository;
import com.project.Event.Registration.Platform.repository.UserRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class OrganizerApplicationService {
    private final OrganizerApplicationRepository organizerApplicationRepository;
    private final UserRepository userRepository;
    private final OrganizerApplicationMapper organizerApplicationMapper;
    private final RefreshTokenService refreshTokenService;
    private final SecurityUtils securityUtils;

    @Transactional
    public OrganizerApplicationResponse organizerApplication(OrganizerApplicationRequest request) {

        User currentUser = securityUtils.getCurrentUser();
        if (currentUser == null) {
            ExceptionUtils.notFound("User Not Found", "USER_NOT_FOUND");
        }

        if (!currentUser.isVerified()) {
            ExceptionUtils.badRequest("User is Not Verified", "USER_NOT_VERIFIED");
        }

        if (currentUser.getRole() != UserRole.ATTENDEE) {
            ExceptionUtils.badRequest("User is not an attendee", "USER_NOT_ATTENDEE");
        }

        if (organizerApplicationRepository.existsByOrganizerId(currentUser.getId())) {
            ExceptionUtils.badRequest("Application already exists", "ORGANIZER_APPLICATION_EXISTS");
        }

        OrganizerApplication application = organizerApplicationMapper.toEntity(request, currentUser);
        application.setStatus(OrganizerApplicationStatus.PENDING);
        OrganizerApplication savedApplication = organizerApplicationRepository.save(application);

        return organizerApplicationMapper.toResponse(savedApplication);
    }

    @Transactional
    public OrganizerApplicationResponse approveOrganizerApplication(Long applicationId) {
        OrganizerApplication application = getOrganizerApplicationById(applicationId);
        User reviewer = getReviewer();

        User organizer = application.getOrganizer();
        validateOrganizer(organizer);
        organizer.setRole(UserRole.ORGANIZER);
        organizer.setUpdatedAt(Instant.now());

        application.setReviewedBy(reviewer);
        application.setReviewedAt(Instant.now());
        application.setStatus(OrganizerApplicationStatus.APPROVED);

        refreshTokenService.revokeAllTokensForUser(organizer);
        return organizerApplicationMapper.toResponse(application);
    }

    @Transactional
    public OrganizerApplicationResponse rejectOrganizerApplication(String rejectReason, long applicationId) {
        OrganizerApplication application = getOrganizerApplicationById(applicationId);
        User reviewer = getReviewer();

        application.setReviewedBy(reviewer);
        application.setReviewedAt(Instant.now());
        application.setStatus(OrganizerApplicationStatus.REJECTED);
        application.setRejectionReason(rejectReason.trim());

        return organizerApplicationMapper.toResponse(application);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrganizerApplicationResponse> getAllOrganizerApplications(OrganizerApplicationStatus status, Pageable pageable) {
        Page<OrganizerApplication> applications;
        if (status == null) {
            applications = organizerApplicationRepository.findAllOrganizerApplications(pageable);
        } else {
            applications = organizerApplicationRepository.findAllOrganizerApplicationsByStatus(status, pageable);
        }

        Page<OrganizerApplicationResponse> applicationResponses = applications.map(organizerApplicationMapper::toResponse);
        return PageResponse.from(applicationResponses);
    }

    @Transactional(readOnly = true)
    public OrganizerApplicationResponse checkApplicationStatus() {
        User user = securityUtils.getCurrentUser();
        if (!user.getRole().equals(UserRole.ATTENDEE) && !user.getRole().equals(UserRole.ORGANIZER)) {
            ExceptionUtils.forbidden("User is not authorized to check application status", "USER_NOT_AUTHORIZED");
        }
        OrganizerApplication organizerApplication = getOrganizerApplicationByUserId(user.getId());
        if (organizerApplication == null) {
            return null;
        }
        return organizerApplicationMapper.toResponse(organizerApplication);
    }

    private void validateOrganizer(User organizer) {
        if (!organizer.isVerified()) {
            ExceptionUtils.badRequest("Organizer Not Verified", "ORGANIZER_NOT_VERIFIED");
        }
        if (organizer.getDeletedAt() != null) {
            ExceptionUtils.badRequest("Organizer account is deactivated", "ORGANIZER_ACCOUNT_DELETED");
        }
    }

    private OrganizerApplication getOrganizerApplicationById(Long applicationId) {
        OrganizerApplication organizerApplication = organizerApplicationRepository
                .findById(applicationId)
                .orElse(null);

        if (organizerApplication == null) {
            ExceptionUtils.notFound("Organizer Application Not Found", "ORGANIZER_APPLICATION_NOT_FOUND");
        }
        return organizerApplication;
    }

    private OrganizerApplication getOrganizerApplicationByUserId(Long userId) {
        return organizerApplicationRepository.findByOrganizerId(userId).orElse(null);
    }

    private User getReviewer() {
        User user = securityUtils.getCurrentUser();

        if (user.getRole() != UserRole.ADMIN) {
            ExceptionUtils.forbidden("User is not authorized to review applications", "USER_NOT_AUTHORIZED");
        }

        if (!user.isVerified()) {
            ExceptionUtils.forbidden("Reviewer is not verified", "USER_NOT_VERIFIED");
        }
        return user;
    }
}
