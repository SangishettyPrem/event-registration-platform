package com.project.Event.Registration.Platform.repository;

import com.project.Event.Registration.Platform.model.User;
import jakarta.persistence.LockModeType;
import org.jspecify.annotations.NonNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.id = :id AND u.deletedAt IS NULL AND u.isVerified = true")
    @NonNull Optional<User> findById(@Param("id") @NonNull Long id);

    @Query("SELECT u.tokenVersion FROM User u WHERE u.id = :id AND u.deletedAt IS NULL")
    Optional<Long> findActiveTokenVersionById(@Param("id") Long id);

}
