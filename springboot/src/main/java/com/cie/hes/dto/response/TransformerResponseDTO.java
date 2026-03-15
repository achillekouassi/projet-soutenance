package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class TransformerResponseDTO {
    private String id;
    private String name;
    private String zone;
    private Integer capacityKva;
    private String voltageHv;
    private String voltageLv;
    private Integer metersCount;
    private Instant installedAt;
    private String status;
    private TransformerReadingResponseDTO latestReading;

    // NOUVEAUX CHAMPS POUR LA CARTE
    private Double latitude;
    private Double longitude;
}