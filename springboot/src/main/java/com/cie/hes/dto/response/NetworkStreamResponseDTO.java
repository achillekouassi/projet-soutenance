package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class NetworkStreamResponseDTO {
    private UUID id;
    private Instant recordedAt;
    private BigDecimal injectionKw;
    private BigDecimal consumptionKw;
    private BigDecimal lossesKw;
    private BigDecimal avgVoltageV;
    private BigDecimal lossRatePct;
}
