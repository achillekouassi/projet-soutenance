package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class MeterReadingResponseDTO {
    private UUID id;
    private String meterId;
    private Instant recordedAt;
    private BigDecimal voltage;
    private BigDecimal currentAmp;
    private BigDecimal powerKw;
    private BigDecimal energyKwh;
    private BigDecimal powerFactor;
    private BigDecimal frequency;
}
