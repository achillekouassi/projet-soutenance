package com.cie.hes.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class MeterResponseDTO {
    private String id;
    private String zone;
    private String transformerId;
    private Instant installedAt;
    private Boolean isActive;
    private List<MeterReadingResponseDTO> readings;  // ← AJOUTER CE CHAMP
}