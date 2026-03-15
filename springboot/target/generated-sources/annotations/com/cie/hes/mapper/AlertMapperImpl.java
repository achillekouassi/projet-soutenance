package com.cie.hes.mapper;

import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.entity.Alert;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-03-10T12:07:05+0100",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Amazon.com Inc.)"
)
@Component
public class AlertMapperImpl implements AlertMapper {

    @Override
    public AlertResponseDTO toDTO(Alert alert) {
        if ( alert == null ) {
            return null;
        }

        AlertResponseDTO.AlertResponseDTOBuilder alertResponseDTO = AlertResponseDTO.builder();

        alertResponseDTO.id( alert.getId() );
        alertResponseDTO.alertType( alert.getAlertType() );
        alertResponseDTO.category( alert.getCategory() );
        alertResponseDTO.message( alert.getMessage() );
        alertResponseDTO.zone( alert.getZone() );
        alertResponseDTO.transformerId( alert.getTransformerId() );
        alertResponseDTO.meterId( alert.getMeterId() );
        alertResponseDTO.createdAt( alert.getCreatedAt() );
        alertResponseDTO.acknowledged( alert.getAcknowledged() );
        alertResponseDTO.acknowledgedAt( alert.getAcknowledgedAt() );
        alertResponseDTO.acknowledgedBy( alert.getAcknowledgedBy() );
        alertResponseDTO.resolved( alert.getResolved() );
        alertResponseDTO.resolvedAt( alert.getResolvedAt() );

        return alertResponseDTO.build();
    }
}
