package com.cie.hes.kafka.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
public class KafkaTransformerReadingDTO {

    @JsonProperty("transformer_id")
    private String transformerId;

    @JsonProperty("recorded_at")
    private Instant recordedAt;

    @JsonProperty("load_pct")
    private BigDecimal loadPct;

    @JsonProperty("voltage_v")
    private BigDecimal voltageV;

    @JsonProperty("phase_a_amp")
    private BigDecimal phaseAAmp;

    @JsonProperty("phase_b_amp")
    private BigDecimal phaseBAmp;

    @JsonProperty("phase_c_amp")
    private BigDecimal phaseCAmp;

    @JsonProperty("imbalance_pct")
    private BigDecimal imbalancePct;

    private String status;

    private String name;
    private String zone;

    @JsonProperty("capacity_kva")
    private Integer capacityKva;

    @JsonProperty("meters_count")
    private Integer metersCount;
}
