package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class TransformerReadingResponseDTO {
    private UUID id;
    private String transformerId;
    private String transformerName;
    private String zone;
    private Instant recordedAt;
    private BigDecimal loadPct;
    private BigDecimal voltageV;
    private BigDecimal phaseAAmp;
    private BigDecimal phaseBAmp;
    private BigDecimal phaseCAmp;
    private BigDecimal imbalancePct;
    private String status;
}
