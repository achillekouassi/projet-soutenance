package com.cie.hes.mapper;

import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.dto.response.TransformerResponseDTO;
import com.cie.hes.entity.Transformer;
import com.cie.hes.entity.TransformerReading;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface TransformerMapper {

    @Mapping(target = "latestReading", ignore = true)
    @Mapping(source = "latitude", target = "latitude")   // AJOUT
    @Mapping(source = "longitude", target = "longitude") // AJOUT
    TransformerResponseDTO toDTO(Transformer transformer);

    @Mapping(source = "transformer.id",   target = "transformerId")
    @Mapping(source = "transformer.name", target = "transformerName")
    @Mapping(source = "transformer.zone", target = "zone")
    TransformerReadingResponseDTO toReadingDTO(TransformerReading reading);
}