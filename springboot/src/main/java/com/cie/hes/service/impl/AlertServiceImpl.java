package com.cie.hes.service.impl;

import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.entity.Alert;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.mapper.AlertMapper;
import com.cie.hes.repository.AlertRepository;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.AlertService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AlertServiceImpl implements AlertService {

    private final AlertRepository alertRepository;
    private final AlertMapper mapper;
    private final SystemSettingsRepository settingsRepository;

    @Override
    public PageResponse<AlertResponseDTO> findAll(Pageable pageable) {
        return PageResponse.from(
                alertRepository.findByOrderByCreatedAtDesc(pageable).map(mapper::toDTO)
        );
    }

    @Override
    public PageResponse<AlertResponseDTO> findByType(String alertType, Pageable pageable) {
        return PageResponse.from(
                alertRepository.findByAlertTypeOrderByCreatedAtDesc(alertType, pageable).map(mapper::toDTO)
        );
    }

    @Override
    public PageResponse<AlertResponseDTO> findByZone(String zone, Pageable pageable) {
        return PageResponse.from(
                alertRepository.findByZoneOrderByCreatedAtDesc(zone, pageable).map(mapper::toDTO)
        );
    }

    @Override
    public PageResponse<AlertResponseDTO> findByTransformer(String transformerId, Pageable pageable) {
        return PageResponse.from(
                alertRepository.findByTransformerIdOrderByCreatedAtDesc(transformerId, pageable).map(mapper::toDTO)
        );
    }

    @Override
    public List<AlertResponseDTO> findUnacknowledged() {
        return alertRepository.findByAcknowledgedFalseOrderByCreatedAtDesc()
                .stream().map(mapper::toDTO).toList();
    }

    @Override
    @Transactional
    public AlertResponseDTO acknowledge(String alertId, String acknowledgedBy) {
        Alert alert = alertRepository.findById(alertId)
                .orElseThrow(() -> new ResourceNotFoundException("Alerte", alertId));
        alert.setAcknowledged(true);
        alert.setAcknowledgedAt(Instant.now());
        alert.setAcknowledgedBy(acknowledgedBy);
        return mapper.toDTO(alertRepository.save(alert));
    }

    @Override
    @Transactional
    public int acknowledgeAll(String acknowledgedBy) {
        return alertRepository.acknowledgeAll(acknowledgedBy);
    }

    @Override
    public Map<String, Long> countByType() {
        SystemSettings settings = getSettings();

        // Récupérer les compteurs
        long criticalCount = alertRepository.countByAlertTypeAndAcknowledgedFalse("critical");
        long warningCount = alertRepository.countByAlertTypeAndAcknowledgedFalse("warning");
        long infoCount = alertRepository.countByAlertTypeAndAcknowledgedFalse("info");
        long total = alertRepository.countByAcknowledgedFalse();

        // Log si des seuils sont dépassés
        if (criticalCount > 0) {
            log.warn("⚠️ {} alertes critiques non acquittées", criticalCount);
        }

        if (warningCount > 10) {
            log.info("📊 Nombre élevé d'alertes attention: {}", warningCount);
        }

        return Map.of(
                "critical", criticalCount,
                "warning", warningCount,
                "info", infoCount,
                "total", total
        );
    }

    @Override
    @Transactional
    public void saveAlert(AlertResponseDTO dto) {
        if (alertRepository.existsById(dto.getId())) {
            log.debug("Alerte {} déjà existante, ignorée", dto.getId());
            return;
        }

        SystemSettings settings = getSettings();

        Alert alert = Alert.builder()
                .id(dto.getId())
                .alertType(dto.getAlertType())
                .category(dto.getCategory())
                .message(dto.getMessage())
                .zone(dto.getZone())
                .transformerId(dto.getTransformerId())
                .meterId(dto.getMeterId())
                .createdAt(dto.getCreatedAt() != null ? dto.getCreatedAt() : Instant.now())
                .acknowledged(false)
                .resolved(false)
                .build();

        alertRepository.save(alert);

        // Log avec niveau approprié selon le type d'alerte
        if ("critical".equals(dto.getAlertType())) {
            log.error("🚨 Alerte CRITIQUE [{}]: {}", dto.getId(), dto.getMessage());
        } else if ("warning".equals(dto.getAlertType())) {
            log.warn("⚠️ Alerte ATTENTION [{}]: {}", dto.getId(), dto.getMessage());
        } else {
            log.info("ℹ️ Alerte INFO [{}]: {}", dto.getId(), dto.getMessage());
        }
    }

    private SystemSettings getSettings() {
        return settingsRepository.findAll()
                .stream()
                .findFirst()
                .orElseGet(() -> {
                    SystemSettings defaultSettings = new SystemSettings();
                    return settingsRepository.save(defaultSettings);
                });
    }
}