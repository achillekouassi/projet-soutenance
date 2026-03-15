package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class AlertResponseDTO {
    private String id;
    private String alertType;
    private String category;
    private String message;
    private String zone;
    private String transformerId;
    private String meterId;
    private Instant createdAt;
    private Boolean acknowledged;
    private Instant acknowledgedAt;
    private String acknowledgedBy;
    private Boolean resolved;
    private Instant resolvedAt;
}
