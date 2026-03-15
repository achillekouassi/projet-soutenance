package com.cie.hes.mapper;

import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.entity.Meter;
import com.cie.hes.entity.MeterReading;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-03-10T12:07:05+0100",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Amazon.com Inc.)"
)
@Component
public class MeterMapperImpl implements MeterMapper {

    @Override
    public MeterResponseDTO toDTO(Meter meter) {
        if ( meter == null ) {
            return null;
        }

        MeterResponseDTO.MeterResponseDTOBuilder meterResponseDTO = MeterResponseDTO.builder();

        meterResponseDTO.id( meter.getId() );
        meterResponseDTO.zone( meter.getZone() );
        meterResponseDTO.transformerId( meter.getTransformerId() );
        meterResponseDTO.installedAt( meter.getInstalledAt() );
        meterResponseDTO.isActive( meter.getIsActive() );
        meterResponseDTO.readings( meterReadingListToMeterReadingResponseDTOList( meter.getReadings() ) );

        return meterResponseDTO.build();
    }

    @Override
    public MeterReadingResponseDTO toReadingDTO(MeterReading reading) {
        if ( reading == null ) {
            return null;
        }

        MeterReadingResponseDTO.MeterReadingResponseDTOBuilder meterReadingResponseDTO = MeterReadingResponseDTO.builder();

        meterReadingResponseDTO.meterId( readingMeterId( reading ) );
        meterReadingResponseDTO.id( reading.getId() );
        meterReadingResponseDTO.recordedAt( reading.getRecordedAt() );
        meterReadingResponseDTO.voltage( reading.getVoltage() );
        meterReadingResponseDTO.currentAmp( reading.getCurrentAmp() );
        meterReadingResponseDTO.powerKw( reading.getPowerKw() );
        meterReadingResponseDTO.energyKwh( reading.getEnergyKwh() );
        meterReadingResponseDTO.powerFactor( reading.getPowerFactor() );
        meterReadingResponseDTO.frequency( reading.getFrequency() );

        return meterReadingResponseDTO.build();
    }

    protected List<MeterReadingResponseDTO> meterReadingListToMeterReadingResponseDTOList(List<MeterReading> list) {
        if ( list == null ) {
            return null;
        }

        List<MeterReadingResponseDTO> list1 = new ArrayList<MeterReadingResponseDTO>( list.size() );
        for ( MeterReading meterReading : list ) {
            list1.add( toReadingDTO( meterReading ) );
        }

        return list1;
    }

    private String readingMeterId(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        Meter meter = meterReading.getMeter();
        if ( meter == null ) {
            return null;
        }
        String id = meter.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
