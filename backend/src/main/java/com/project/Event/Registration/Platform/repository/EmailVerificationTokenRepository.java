package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.EmailVerificationToken;
import com.project.Event.Registration.Platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, Long> {
    Optional<EmailVerificationToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE EmailVerificationToken t SET t.used = true where t.user = :user AND t.used = false")
    void markTokenAsUsedByUserId(User user);

    // Used for cooldown rate-limiting (e.g., prevent resending within 60 seconds)
    Optional<EmailVerificationToken> findTopByUserOrderByCreatedAtDesc(User user);
}
