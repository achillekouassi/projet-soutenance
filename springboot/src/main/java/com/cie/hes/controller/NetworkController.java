package com.cie.hes.controller;

import com.cie.hes.dto.response.KpiSnapshotResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.ZoneResponseDTO;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.service.NetworkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/network")
@RequiredArgsConstructor
public class NetworkController {

    private final NetworkService networkService;

    @GetMapping("/stream/latest")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<NetworkStreamResponseDTO>> getLatestStream() {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getLatestStream()));
    }

    @GetMapping("/stream/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<NetworkStreamResponseDTO>>> getStreamHistory(
            @RequestParam Instant from,
            @RequestParam Instant to) {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getStreamHistory(from, to)));
    }

    @GetMapping("/stream/last/{n}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<NetworkStreamResponseDTO>>> getLastNStreams(
            @PathVariable int n) {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getLastNStreams(n)));
    }

    @GetMapping("/kpi/latest")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<KpiSnapshotResponseDTO>> getLatestKpi() {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getLatestKpi()));
    }

    @GetMapping("/zones")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<List<ZoneResponseDTO>>> getAllZones() {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getAllZones()));
    }

    @GetMapping("/zones/{name}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISEUR', 'OPERATEUR')")
    public ResponseEntity<ApiResponse<ZoneResponseDTO>> getZone(@PathVariable String name) {
        return ResponseEntity.ok(ApiResponse.ok(networkService.getZone(name)));
    }
}