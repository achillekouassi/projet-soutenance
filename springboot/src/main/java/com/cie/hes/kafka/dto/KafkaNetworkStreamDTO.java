package com.cie.hes.kafka.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
public class KafkaNetworkStreamDTO {

    @JsonProperty("recorded_at")
    private Instant recordedAt;

    @JsonProperty("injection_kw")
    private BigDecimal injectionKw;

    @JsonProperty("consumption_kw")
    private BigDecimal consumptionKw;

    @JsonProperty("losses_kw")
    private BigDecimal lossesKw;

    @JsonProperty("avg_voltage_v")
    private BigDecimal avgVoltageV;

    @JsonProperty("loss_rate_pct")
    private BigDecimal lossRatePct;
}
