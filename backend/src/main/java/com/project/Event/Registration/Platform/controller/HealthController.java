package com.project.Event.Registration.Platform.controller;

import com.project.Event.Registration.Platform.dto.responseDto.HealthCheckResponse;
import com.project.Event.Registration.Platform.service.HealthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/health")
@RequiredArgsConstructor
public class HealthController {
    private final HealthService healthService;

    @GetMapping
    public ResponseEntity<HealthCheckResponse> checkHealth() {
        String dbStatus = healthService.getDBStatus();
        return ResponseEntity.ok(new HealthCheckResponse("UP", dbStatus, Instant.now()));
    }
}