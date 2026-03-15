package com.cie.hes.controller;

import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.dto.response.TransformerResponseDTO;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.service.TransformerService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/transformers")
@RequiredArgsConstructor
public class TransformerController {

    private final TransformerService transformerService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<TransformerResponseDTO>>> getAll() {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.findAll()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<TransformerResponseDTO>> getById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.findById(id)));
    }

    @GetMapping("/zone/{zone}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<TransformerResponseDTO>>> getByZone(@PathVariable String zone) {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.findByZone(zone)));
    }

    // ✅ NOUVEL ENDPOINT : Récupérer les compteurs d'un transformateur
    @GetMapping("/{id}/meters")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<MeterResponseDTO>>> getMetersByTransformerId(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.getMetersByTransformerId(id)));
    }

    @GetMapping("/latest")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<TransformerReadingResponseDTO>>> getLatestAll() {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.getLatestAllTransformers()));
    }

    @GetMapping("/{id}/readings")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<TransformerReadingResponseDTO>>> getReadings(
            @PathVariable String id,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "50") int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by("recordedAt").descending());
        return ResponseEntity.ok(ApiResponse.ok(transformerService.getReadings(id, pageable)));
    }

    @GetMapping("/{id}/readings/latest")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<TransformerReadingResponseDTO>> getLatestReading(
            @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.getLatestReading(id)));
    }

    @GetMapping("/{id}/readings/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<TransformerReadingResponseDTO>>> getHistory(
            @PathVariable String id,
            @RequestParam Instant from,
            @RequestParam Instant to) {
        return ResponseEntity.ok(ApiResponse.ok(transformerService.getReadingsBetween(id, from, to)));
    }
}