package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
public class ZoneResponseDTO {
    private String name;
    private BigDecimal loadPct;
    private Integer metersCount;
    private BigDecimal lossPct;
    private Instant updatedAt;
}
