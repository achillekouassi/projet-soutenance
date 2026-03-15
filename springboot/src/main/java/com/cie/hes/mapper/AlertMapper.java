package com.cie.hes.mapper;

import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.entity.Alert;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AlertMapper {
    AlertResponseDTO toDTO(Alert alert);
}
