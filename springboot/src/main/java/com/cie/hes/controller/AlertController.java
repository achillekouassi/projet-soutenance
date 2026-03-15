package com.cie.hes.controller;

import com.cie.hes.dto.request.AcknowledgeAlertRequestDTO;
import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.service.AlertService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<AlertResponseDTO>>> getAll(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(ApiResponse.ok(alertService.findAll(pageable)));
    }

    @GetMapping("/type/{alertType}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<AlertResponseDTO>>> getByType(
            @PathVariable String alertType,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(ApiResponse.ok(alertService.findByType(alertType, pageable)));
    }

    @GetMapping("/zone/{zone}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<AlertResponseDTO>>> getByZone(
            @PathVariable String zone,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                alertService.findByZone(zone, PageRequest.of(page, size))));
    }

    @GetMapping("/transformer/{transformerId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<PageResponse<AlertResponseDTO>>> getByTransformer(
            @PathVariable String transformerId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                alertService.findByTransformer(transformerId, PageRequest.of(page, size))));
    }

    @GetMapping("/unacknowledged")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<AlertResponseDTO>>> getUnacknowledged() {
        return ResponseEntity.ok(ApiResponse.ok(alertService.findUnacknowledged()));
    }

    @GetMapping("/count")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> countByType() {
        return ResponseEntity.ok(ApiResponse.ok(alertService.countByType()));
    }

    @PatchMapping("/{id}/acknowledge")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR')")
    public ResponseEntity<ApiResponse<AlertResponseDTO>> acknowledge(
            @PathVariable String id,
            @Valid @RequestBody AcknowledgeAlertRequestDTO request) {
        return ResponseEntity.ok(ApiResponse.ok(
                alertService.acknowledge(id, request.getAcknowledgedBy()),
                "Alerte acquittée avec succès"));
    }

    @PatchMapping("/acknowledge-all")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR')")
    public ResponseEntity<ApiResponse<Integer>> acknowledgeAll(
            @Valid @RequestBody AcknowledgeAlertRequestDTO request) {
        int count = alertService.acknowledgeAll(request.getAcknowledgedBy());
        return ResponseEntity.ok(ApiResponse.ok(count, count + " alerte(s) acquittée(s)"));
    }
}