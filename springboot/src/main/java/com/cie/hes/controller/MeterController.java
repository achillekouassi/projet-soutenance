package com.cie.hes.controller;

import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.service.MeterService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/meters")
@RequiredArgsConstructor
public class MeterController {

    private final MeterService meterService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<MeterResponseDTO>>> getAll() {
        return ResponseEntity.ok(ApiResponse.ok(meterService.findAll()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<MeterResponseDTO>> getById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(meterService.findById(id)));
    }

    @GetMapping("/zone/{zone}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<MeterResponseDTO>>> getByZone(@PathVariable String zone) {
        return ResponseEntity.ok(ApiResponse.ok(meterService.findByZone(zone)));
    }

    @GetMapping("/{id}/readings")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<MeterReadingResponseDTO>>> getReadings(
            @PathVariable String id,
            @RequestParam(defaultValue = "0")   int page,
            @RequestParam(defaultValue = "100") int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by("recordedAt").descending());
        return ResponseEntity.ok(ApiResponse.ok(meterService.getReadings(id, pageable)));
    }

    @GetMapping("/{id}/readings/latest")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<MeterReadingResponseDTO>> getLatest(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(meterService.getLatestReading(id)));
    }

    @GetMapping("/{id}/readings/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<MeterReadingResponseDTO>>> getHistory(
            @PathVariable String id,
            @RequestParam Instant from,
            @RequestParam Instant to) {
        return ResponseEntity.ok(ApiResponse.ok(meterService.getReadingsBetween(id, from, to)));
    }
}