package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.OrganizerApplication;
import com.project.Event.Registration.Platform.model.OrganizerApplicationStatus;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OrganizerApplicationRepository extends JpaRepository<OrganizerApplication, Long> {

    @Query("SELECT CASE WHEN COUNT(a) > 0 THEN true ELSE false END FROM OrganizerApplication a WHERE a.organizer.id = :organizerId AND (a.status = 'APPROVED' OR a.status = 'PENDING')")
    boolean existsByOrganizerId(@Param("organizerId") Long organizerId);

    @Query("SELECT e FROM OrganizerApplication e")
    Page<OrganizerApplication> findAllOrganizerApplications(Pageable pageable);

    @Query("SELECT e FROM OrganizerApplication e WHERE e.status = :status")
    Page<OrganizerApplication> findAllOrganizerApplicationsByStatus(@Param("status") OrganizerApplicationStatus status, Pageable pageable);

    @Query("SELECT e FROM OrganizerApplication e JOIN FETCH e.organizer WHERE e.id = :id")
    @NullMarked
    Optional<OrganizerApplication> findById(@Param("id") Long id);

    Optional<OrganizerApplication> findByOrganizerId(Long organizerId);
}
