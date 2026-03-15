package com.cie.hes.mapper;

import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.entity.Meter;
import com.cie.hes.entity.MeterReading;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface MeterMapper {

    MeterResponseDTO toDTO(Meter meter);

    @Mapping(source = "meter.id", target = "meterId")
    MeterReadingResponseDTO toReadingDTO(MeterReading reading);
}
