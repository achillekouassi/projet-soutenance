package com.cie.hes.kafka.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
public class KafkaMeterReadingDTO {
    private String id;

    @JsonProperty("meter_id")
    private String meterId;

    @JsonProperty("recorded_at")
    private Instant recordedAt;

    private BigDecimal voltage;

    @JsonProperty("current_amp")
    private BigDecimal currentAmp;

    @JsonProperty("power_kw")
    private BigDecimal powerKw;

    @JsonProperty("energy_kwh")
    private BigDecimal energyKwh;

    @JsonProperty("power_factor")
    private BigDecimal powerFactor;

    private BigDecimal frequency;
}
