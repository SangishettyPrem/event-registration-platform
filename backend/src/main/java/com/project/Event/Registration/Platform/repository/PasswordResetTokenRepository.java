package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.PasswordResetToken;
import com.project.Event.Registration.Platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE PasswordResetToken t SET t.used = true WHERE t.user = :user AND t.used = false")
    void invalidateAllActiveTokensForUser(User user);

    Optional<PasswordResetToken> findTopByUserOrderByCreatedAtDesc(User user);
}
