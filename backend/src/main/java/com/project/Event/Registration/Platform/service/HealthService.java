package com.project.Event.Registration.Platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class HealthService {
    private final JdbcTemplate jdbcTemplate;

    public String getDBStatus() {
        String status = "DOWN";
        try {
            jdbcTemplate.execute("SELECT 1");
            status = "UP";
        } catch (Exception e) {
            status = "DOWN";
            System.out.println("Database connection failed: " + e.getMessage());
        }
        return status;
    }
}
