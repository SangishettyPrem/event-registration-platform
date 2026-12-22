package com.project.Event.Registration.Platform.dto.responseDto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class HealthCheckResponse {
    private String serviceStatus;
    private String dbStatus;
    private Instant timeStamp;
}

