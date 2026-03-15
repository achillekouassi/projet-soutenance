package com.cie.hes.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AcknowledgeAlertRequestDTO {

    @NotBlank(message = "L'utilisateur est obligatoire")
    private String acknowledgedBy;
}
