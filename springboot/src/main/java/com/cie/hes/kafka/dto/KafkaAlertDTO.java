package com.cie.hes.kafka.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.Instant;

@Data
public class KafkaAlertDTO {
    private String id;

    @JsonProperty("alert_type")
    private String alertType;

    private String category;
    private String message;
    private String zone;

    @JsonProperty("transformer_id")
    private String transformerId;

    @JsonProperty("meter_id")
    private String meterId;

    @JsonProperty("created_at")
    private Instant createdAt;
}
