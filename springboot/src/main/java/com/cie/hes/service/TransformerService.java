package com.cie.hes.service;

import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.dto.response.TransformerResponseDTO;
import com.cie.hes.generic.PageResponse;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;

public interface TransformerService {

    List<TransformerResponseDTO> findAll();

    TransformerResponseDTO findById(String id);

    List<TransformerResponseDTO> findByZone(String zone);

    // ✅ NOUVELLE MÉTHODE : Récupérer les compteurs d'un transformateur
    List<MeterResponseDTO> getMetersByTransformerId(String transformerId);

    PageResponse<TransformerReadingResponseDTO> getReadings(String transformerId, Pageable pageable);

    List<TransformerReadingResponseDTO> getReadingsBetween(String transformerId, Instant from, Instant to);

    TransformerReadingResponseDTO getLatestReading(String transformerId);

    List<TransformerReadingResponseDTO> getLatestAllTransformers();

    void saveReading(TransformerReadingResponseDTO dto);
}