package com.cie.hes.controller;

import com.cie.hes.entity.SystemSettings;
import com.cie.hes.generic.ApiResponse;
import com.cie.hes.service.SystemSettingsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/config")
@RequiredArgsConstructor
@Slf4j
public class ConfigController {

    private final SystemSettingsService settingsService;

    @GetMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SystemSettings>> getSettings() {
        log.info("📥 Récupération des paramètres système");
        SystemSettings settings = settingsService.getOrCreateSettings();  // ← Utilise la nouvelle méthode
        return ResponseEntity.ok(ApiResponse.ok(settings));
    }

    @PostMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SystemSettings>> updateSettings(
            @RequestBody SystemSettings settings) {
        log.info("📤 Mise à jour des paramètres: {}", settings);
        SystemSettings updated = settingsService.updateSettings(settings);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Paramètres mis à jour avec succès"));
    }
}