package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class KpiSnapshotResponseDTO {
    private UUID id;
    private Instant recordedAt;
    private Integer totalMeters;
    private Integer activeTransformers;
    private Integer criticalAlerts;
    private Integer warningAlerts;
    private BigDecimal networkLossPct;
    private BigDecimal avgVoltageV;
    private BigDecimal imbalanceRatePct;
    private BigDecimal overloadedTrPct;
}
