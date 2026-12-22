package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.RefreshToken;
import com.project.Event.Registration.Platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;

import java.util.List;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    void deleteByUser(User user);

    List<RefreshToken> findByUser(User user);
}
