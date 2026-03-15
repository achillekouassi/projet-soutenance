package com.cie.hes.service;

import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.generic.PageResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface AlertService {

    PageResponse<AlertResponseDTO> findAll(Pageable pageable);

    PageResponse<AlertResponseDTO> findByType(String alertType, Pageable pageable);

    PageResponse<AlertResponseDTO> findByZone(String zone, Pageable pageable);

    PageResponse<AlertResponseDTO> findByTransformer(String transformerId, Pageable pageable);

    List<AlertResponseDTO> findUnacknowledged();

    AlertResponseDTO acknowledge(String alertId, String acknowledgedBy);

    int acknowledgeAll(String acknowledgedBy);

    Map<String, Long> countByType();

    void saveAlert(AlertResponseDTO dto);
}
