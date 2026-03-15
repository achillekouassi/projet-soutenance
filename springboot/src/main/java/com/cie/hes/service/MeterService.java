package com.cie.hes.service;

import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.generic.PageResponse;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;

public interface MeterService {

    List<MeterResponseDTO> findAll();

    MeterResponseDTO findById(String id);

    List<MeterResponseDTO> findByZone(String zone);

    PageResponse<MeterReadingResponseDTO> getReadings(String meterId, Pageable pageable);

    List<MeterReadingResponseDTO> getReadingsBetween(String meterId, Instant from, Instant to);

    MeterReadingResponseDTO getLatestReading(String meterId);

    void saveReading(MeterReadingResponseDTO dto);
}
