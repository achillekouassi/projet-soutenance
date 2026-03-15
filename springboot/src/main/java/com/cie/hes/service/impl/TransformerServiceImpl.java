package com.cie.hes.service.impl;

import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.dto.response.TransformerResponseDTO;
import com.cie.hes.entity.Meter;
import com.cie.hes.entity.MeterReading;
import com.cie.hes.entity.Transformer;
import com.cie.hes.entity.TransformerReading;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.mapper.MeterMapper;
import com.cie.hes.mapper.TransformerMapper;
import com.cie.hes.repository.MeterRepository;
import com.cie.hes.repository.MeterReadingRepository;
import com.cie.hes.repository.TransformerReadingRepository;
import com.cie.hes.repository.TransformerRepository;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.TransformerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class TransformerServiceImpl implements TransformerService {

    private final TransformerRepository transformerRepository;
    private final TransformerReadingRepository readingRepository;
    private final MeterRepository meterRepository;  // ← AJOUTER
    private final MeterReadingRepository meterReadingRepository;  // ← AJOUTER
    private final TransformerMapper mapper;
    private final MeterMapper meterMapper;  // ← AJOUTER
    private final SystemSettingsRepository settingsRepository;

    @Override
    public List<TransformerResponseDTO> findAll() {
        SystemSettings settings = getSettings();

        return transformerRepository.findAll().stream()
                .map(tr -> {
                    TransformerResponseDTO dto = mapper.toDTO(tr);
                    readingRepository.findTopByTransformerIdOrderByRecordedAtDesc(tr.getId())
                            .ifPresent(r -> {
                                dto.setLatestReading(mapper.toReadingDTO(r));
                                dto.setStatus(determineStatus(r, settings));
                            });
                    return dto;
                })
                .toList();
    }

    @Override
    public TransformerResponseDTO findById(String id) {
        SystemSettings settings = getSettings();

        Transformer tr = transformerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transformateur", id));

        TransformerResponseDTO dto = mapper.toDTO(tr);
        readingRepository.findTopByTransformerIdOrderByRecordedAtDesc(id)
                .ifPresent(r -> {
                    dto.setLatestReading(mapper.toReadingDTO(r));
                    dto.setStatus(determineStatus(r, settings));
                });

        return dto;
    }

    @Override
    public List<TransformerResponseDTO> findByZone(String zone) {
        SystemSettings settings = getSettings();

        return transformerRepository.findByZone(zone).stream()
                .map(tr -> {
                    TransformerResponseDTO dto = mapper.toDTO(tr);
                    readingRepository.findTopByTransformerIdOrderByRecordedAtDesc(tr.getId())
                            .ifPresent(r -> dto.setStatus(determineStatus(r, settings)));
                    return dto;
                })
                .toList();
    }

    // ✅ NOUVELLE MÉTHODE : Récupérer les compteurs d'un transformateur
    @Override
    public List<MeterResponseDTO> getMetersByTransformerId(String transformerId) {
        // Vérifier que le transformateur existe
        transformerRepository.findById(transformerId)
                .orElseThrow(() -> new ResourceNotFoundException("Transformateur", transformerId));

        // Récupérer tous les compteurs associés à ce transformateur
        return meterRepository.findByTransformerId(transformerId).stream()
                .map(meter -> {
                    // Récupérer les 5 dernières lectures pour ce compteur
                    List<MeterReading> latestReadings = meterReadingRepository
                            .findTop5ByMeterIdOrderByRecordedAtDesc(meter.getId());

                    return MeterResponseDTO.builder()
                            .id(meter.getId())
                            .zone(meter.getZone())
                            .transformerId(meter.getTransformerId())
                            .installedAt(meter.getInstalledAt())
                            .isActive(meter.getIsActive())
                            .readings(latestReadings.stream()
                                    .map(meterMapper::toReadingDTO)
                                    .collect(Collectors.toList()))
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public PageResponse<TransformerReadingResponseDTO> getReadings(String transformerId, Pageable pageable) {
        transformerRepository.findById(transformerId)
                .orElseThrow(() -> new ResourceNotFoundException("Transformateur", transformerId));
        return PageResponse.from(
                readingRepository.findByTransformerIdOrderByRecordedAtDesc(transformerId, pageable)
                        .map(mapper::toReadingDTO)
        );
    }

    @Override
    public List<TransformerReadingResponseDTO> getReadingsBetween(String transformerId, Instant from, Instant to) {
        return readingRepository
                .findByTransformerIdAndRecordedAtBetweenOrderByRecordedAtDesc(transformerId, from, to)
                .stream()
                .map(mapper::toReadingDTO)
                .toList();
    }

    @Override
    public TransformerReadingResponseDTO getLatestReading(String transformerId) {
        SystemSettings settings = getSettings();

        return readingRepository.findTopByTransformerIdOrderByRecordedAtDesc(transformerId)
                .map(reading -> {
                    TransformerReadingResponseDTO dto = mapper.toReadingDTO(reading);
                    dto.setStatus(determineStatus(reading, settings));
                    return dto;
                })
                .orElseThrow(() -> new ResourceNotFoundException("Lecture transformateur", transformerId));
    }

    @Override
    public List<TransformerReadingResponseDTO> getLatestAllTransformers() {
        SystemSettings settings = getSettings();

        return transformerRepository.findAll().stream()
                .flatMap(tr -> readingRepository
                        .findTopByTransformerIdOrderByRecordedAtDesc(tr.getId())
                        .stream()
                        .map(reading -> {
                            TransformerReadingResponseDTO dto = mapper.toReadingDTO(reading);
                            dto.setStatus(determineStatus(reading, settings));
                            return dto;
                        }))
                .toList();
    }

    @Override
    @Transactional
    public void saveReading(TransformerReadingResponseDTO dto) {
        SystemSettings settings = getSettings();

        Transformer tr = transformerRepository.findById(dto.getTransformerId())
                .orElseThrow(() -> new ResourceNotFoundException("Transformateur", dto.getTransformerId()));

        String status = determineStatusFromLoad(dto.getLoadPct(), settings);

        TransformerReading reading = TransformerReading.builder()
                .transformer(tr)
                .recordedAt(dto.getRecordedAt() != null ? dto.getRecordedAt() : Instant.now())
                .loadPct(dto.getLoadPct())
                .voltageV(dto.getVoltageV())
                .phaseAAmp(dto.getPhaseAAmp())
                .phaseBAmp(dto.getPhaseBAmp())
                .phaseCAmp(dto.getPhaseCAmp())
                .imbalancePct(dto.getImbalancePct())
                .status(status)
                .build();

        readingRepository.save(reading);

        checkTransformerAnomalies(tr, reading, settings);

        log.debug("Mesure TR {} sauvegardée: charge={}%, statut={}",
                dto.getTransformerId(), dto.getLoadPct(), status);
    }

    private String determineStatus(TransformerReading reading, SystemSettings settings) {
        if (reading.getLoadPct() == null) {
            return "normal";
        }
        return determineStatusFromLoad(reading.getLoadPct(), settings);
    }

    private String determineStatusFromLoad(BigDecimal load, SystemSettings settings) {
        if (load == null) {
            return "normal";
        }

        BigDecimal overloadThreshold = BigDecimal.valueOf(settings.getTransformerOverloadThreshold());
        BigDecimal warningThreshold = BigDecimal.valueOf(settings.getTransformerOverloadThreshold() - 15);

        if (load.compareTo(overloadThreshold) >= 0) {
            return "critical";
        } else if (load.compareTo(warningThreshold) >= 0) {
            return "warning";
        } else {
            return "normal";
        }
    }

    private void checkTransformerAnomalies(Transformer transformer, TransformerReading reading, SystemSettings settings) {
        List<String> anomalies = new java.util.ArrayList<>();

        if (reading.getLoadPct() != null) {
            if (reading.getLoadPct().compareTo(BigDecimal.valueOf(settings.getTransformerOverloadThreshold())) >= 0) {
                anomalies.add("SURCHARGE");
                log.warn("🚨 Surcharge sur transformateur {}: {}% (seuil: {}%)",
                        transformer.getId(), reading.getLoadPct(), settings.getTransformerOverloadThreshold());
            } else if (reading.getLoadPct().compareTo(BigDecimal.valueOf(settings.getTransformerOverloadThreshold() - 15)) >= 0) {
                anomalies.add("CHARGE ÉLEVÉE");
                log.warn("⚠️ Charge élevée sur transformateur {}: {}%",
                        transformer.getId(), reading.getLoadPct());
            }
        }

        if (reading.getImbalancePct() != null) {
            if (reading.getImbalancePct().compareTo(BigDecimal.valueOf(settings.getImbalanceThreshold())) >= 0) {
                anomalies.add("DÉSÉQUILIBRE PHASES");
                log.warn("⚠️ Déséquilibre phases sur transformateur {}: {}% (seuil: {}%)",
                        transformer.getId(), reading.getImbalancePct(), settings.getImbalanceThreshold());
            }
        }

        if (reading.getVoltageV() != null) {
            if (reading.getVoltageV().compareTo(BigDecimal.valueOf(settings.getVoltageMinThreshold())) < 0) {
                anomalies.add("TENSION BASSE");
                log.warn("⚠️ Tension basse sur transformateur {}: {}V (seuil: {}V)",
                        transformer.getId(), reading.getVoltageV(), settings.getVoltageMinThreshold());
            }
            if (reading.getVoltageV().compareTo(BigDecimal.valueOf(settings.getVoltageMaxThreshold())) > 0) {
                anomalies.add("TENSION HAUTE");
                log.warn("⚠️ Tension haute sur transformateur {}: {}V (seuil: {}V)",
                        transformer.getId(), reading.getVoltageV(), settings.getVoltageMaxThreshold());
            }
        }

        if (reading.getPhaseAAmp() != null && reading.getPhaseBAmp() != null && reading.getPhaseCAmp() != null) {
            BigDecimal avg = reading.getPhaseAAmp()
                    .add(reading.getPhaseBAmp())
                    .add(reading.getPhaseCAmp())
                    .divide(BigDecimal.valueOf(3), 2, java.math.RoundingMode.HALF_UP);

            BigDecimal maxDeviation = BigDecimal.ZERO;
            if (avg.compareTo(BigDecimal.ZERO) > 0) {
                maxDeviation = reading.getPhaseAAmp().subtract(avg).abs()
                        .max(reading.getPhaseBAmp().subtract(avg).abs())
                        .max(reading.getPhaseCAmp().subtract(avg).abs())
                        .multiply(BigDecimal.valueOf(100))
                        .divide(avg, 2, java.math.RoundingMode.HALF_UP);
            }

            if (maxDeviation.compareTo(BigDecimal.valueOf(20)) > 0) {
                anomalies.add("DÉSÉQUILIBRE COURANT");
                log.warn("⚠️ Déséquilibre courant sur transformateur {}: {}%",
                        transformer.getId(), maxDeviation);
            }
        }

        if (!anomalies.isEmpty()) {
            log.warn("🔴 Anomalies détectées sur transformateur {}: {}", transformer.getId(), anomalies);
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