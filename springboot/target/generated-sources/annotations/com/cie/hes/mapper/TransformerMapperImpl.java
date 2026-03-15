package com.cie.hes.mapper;

import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.dto.response.TransformerResponseDTO;
import com.cie.hes.entity.Transformer;
import com.cie.hes.entity.TransformerReading;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-03-10T12:07:05+0100",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Amazon.com Inc.)"
)
@Component
public class TransformerMapperImpl implements TransformerMapper {

    @Override
    public TransformerResponseDTO toDTO(Transformer transformer) {
        if ( transformer == null ) {
            return null;
        }

        TransformerResponseDTO.TransformerResponseDTOBuilder transformerResponseDTO = TransformerResponseDTO.builder();

        transformerResponseDTO.latitude( transformer.getLatitude() );
        transformerResponseDTO.longitude( transformer.getLongitude() );
        transformerResponseDTO.id( transformer.getId() );
        transformerResponseDTO.name( transformer.getName() );
        transformerResponseDTO.zone( transformer.getZone() );
        transformerResponseDTO.capacityKva( transformer.getCapacityKva() );
        transformerResponseDTO.voltageHv( transformer.getVoltageHv() );
        transformerResponseDTO.voltageLv( transformer.getVoltageLv() );
        transformerResponseDTO.metersCount( transformer.getMetersCount() );
        transformerResponseDTO.installedAt( transformer.getInstalledAt() );

        return transformerResponseDTO.build();
    }

    @Override
    public TransformerReadingResponseDTO toReadingDTO(TransformerReading reading) {
        if ( reading == null ) {
            return null;
        }

        TransformerReadingResponseDTO.TransformerReadingResponseDTOBuilder transformerReadingResponseDTO = TransformerReadingResponseDTO.builder();

        transformerReadingResponseDTO.transformerId( readingTransformerId( reading ) );
        transformerReadingResponseDTO.transformerName( readingTransformerName( reading ) );
        transformerReadingResponseDTO.zone( readingTransformerZone( reading ) );
        transformerReadingResponseDTO.id( reading.getId() );
        transformerReadingResponseDTO.recordedAt( reading.getRecordedAt() );
        transformerReadingResponseDTO.loadPct( reading.getLoadPct() );
        transformerReadingResponseDTO.voltageV( reading.getVoltageV() );
        transformerReadingResponseDTO.phaseAAmp( reading.getPhaseAAmp() );
        transformerReadingResponseDTO.phaseBAmp( reading.getPhaseBAmp() );
        transformerReadingResponseDTO.phaseCAmp( reading.getPhaseCAmp() );
        transformerReadingResponseDTO.imbalancePct( reading.getImbalancePct() );
        transformerReadingResponseDTO.status( reading.getStatus() );

        return transformerReadingResponseDTO.build();
    }

    private String readingTransformerId(TransformerReading transformerReading) {
        if ( transformerReading == null ) {
            return null;
        }
        Transformer transformer = transformerReading.getTransformer();
        if ( transformer == null ) {
            return null;
        }
        String id = transformer.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String readingTransformerName(TransformerReading transformerReading) {
        if ( transformerReading == null ) {
            return null;
        }
        Transformer transformer = transformerReading.getTransformer();
        if ( transformer == null ) {
            return null;
        }
        String name = transformer.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String readingTransformerZone(TransformerReading transformerReading) {
        if ( transformerReading == null ) {
            return null;
        }
        Transformer transformer = transformerReading.getTransformer();
        if ( transformer == null ) {
            return null;
        }
        String zone = transformer.getZone();
        if ( zone == null ) {
            return null;
        }
        return zone;
    }
}
