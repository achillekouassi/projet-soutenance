package com.cie.hes.service.impl;

import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.dto.response.MeterResponseDTO;
import com.cie.hes.entity.Meter;
import com.cie.hes.entity.MeterReading;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.generic.PageResponse;
import com.cie.hes.mapper.MeterMapper;
import com.cie.hes.repository.MeterReadingRepository;
import com.cie.hes.repository.MeterRepository;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.MeterService;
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
public class MeterServiceImpl implements MeterService {

    private final MeterRepository meterRepository;
    private final MeterReadingRepository readingRepository;
    private final MeterMapper mapper;
    private final SystemSettingsRepository settingsRepository;

    @Override
    public List<MeterResponseDTO> findAll() {
        return meterRepository.findAll().stream()
                .map(meter -> {
                    // Récupérer les 5 dernières lectures pour ce compteur
                    List<MeterReading> latestReadings = readingRepository
                            .findTop5ByMeterIdOrderByRecordedAtDesc(meter.getId());

                    // Convertir en DTO et ajouter les lectures
                    MeterResponseDTO dto = mapper.toDTO(meter);

                    // Utiliser Reflection ou builder pour ajouter les lectures
                    return MeterResponseDTO.builder()
                            .id(meter.getId())
                            .zone(meter.getZone())
                            .transformerId(meter.getTransformerId())
                            .installedAt(meter.getInstalledAt())
                            .isActive(meter.getIsActive())
                            .readings(latestReadings.stream()
                                    .map(mapper::toReadingDTO)
                                    .collect(Collectors.toList()))
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public MeterResponseDTO findById(String id) {
        Meter meter = meterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Compteur", id));

        // Récupérer les 10 dernières lectures pour ce compteur
        List<MeterReading> latestReadings = readingRepository
                .findTop10ByMeterIdOrderByRecordedAtDesc(meter.getId());

        return MeterResponseDTO.builder()
                .id(meter.getId())
                .zone(meter.getZone())
                .transformerId(meter.getTransformerId())
                .installedAt(meter.getInstalledAt())
                .isActive(meter.getIsActive())
                .readings(latestReadings.stream()
                        .map(mapper::toReadingDTO)
                        .collect(Collectors.toList()))
                .build();
    }

    @Override
    public List<MeterResponseDTO> findByZone(String zone) {
        return meterRepository.findByZone(zone).stream()
                .map(meter -> {
                    List<MeterReading> latestReadings = readingRepository
                            .findTop5ByMeterIdOrderByRecordedAtDesc(meter.getId());

                    return MeterResponseDTO.builder()
                            .id(meter.getId())
                            .zone(meter.getZone())
                            .transformerId(meter.getTransformerId())
                            .installedAt(meter.getInstalledAt())
                            .isActive(meter.getIsActive())
                            .readings(latestReadings.stream()
                                    .map(mapper::toReadingDTO)
                                    .collect(Collectors.toList()))
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Override
    public PageResponse<MeterReadingResponseDTO> getReadings(String meterId, Pageable pageable) {
        meterRepository.findById(meterId)
                .orElseThrow(() -> new ResourceNotFoundException("Compteur", meterId));
        return PageResponse.from(
                readingRepository.findByMeterIdOrderByRecordedAtDesc(meterId, pageable)
                        .map(mapper::toReadingDTO)
        );
    }

    @Override
    public List<MeterReadingResponseDTO> getReadingsBetween(String meterId, Instant from, Instant to) {
        return readingRepository.findByMeterIdAndRecordedAtBetweenOrderByRecordedAtDesc(meterId, from, to)
                .stream().map(mapper::toReadingDTO).toList();
    }

    @Override
    public MeterReadingResponseDTO getLatestReading(String meterId) {
        return readingRepository.findTopByMeterIdOrderByRecordedAtDesc(meterId)
                .map(mapper::toReadingDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Lecture compteur", meterId));
    }

    @Override
    @Transactional
    public void saveReading(MeterReadingResponseDTO dto) {
        SystemSettings settings = getSettings();

        Meter meter = meterRepository.findById(dto.getMeterId())
                .orElseGet(() -> {
                    // Auto-création du compteur s'il n'existe pas encore
                    Meter m = Meter.builder()
                            .id(dto.getMeterId())
                            .zone("Inconnu")
                            .isActive(true)
                            .installedAt(Instant.now())
                            .build();
                    log.info("📊 Nouveau compteur créé: {}", dto.getMeterId());
                    return meterRepository.save(m);
                });

        MeterReading reading = MeterReading.builder()
                .meter(meter)
                .recordedAt(dto.getRecordedAt() != null ? dto.getRecordedAt() : Instant.now())
                .voltage(dto.getVoltage())
                .currentAmp(dto.getCurrentAmp())
                .powerKw(dto.getPowerKw())
                .energyKwh(dto.getEnergyKwh())
                .powerFactor(dto.getPowerFactor())
                .frequency(dto.getFrequency())
                .build();

        readingRepository.save(reading);

        // Vérifier les anomalies
        checkForAnomalies(meter, reading, settings);

        log.debug("Lecture compteur {} sauvegardée: {}V {}kW",
                dto.getMeterId(), dto.getVoltage(), dto.getPowerKw());
    }

    /**
     * Vérifie les anomalies sur les lectures de compteur
     */
    private void checkForAnomalies(Meter meter, MeterReading reading, SystemSettings settings) {
        List<String> anomalies = new java.util.ArrayList<>();

        // Vérifier la tension (min/max)
        if (reading.getVoltage() != null) {
            if (reading.getVoltage().compareTo(BigDecimal.valueOf(settings.getVoltageMinThreshold())) < 0) {
                anomalies.add("TENSION BASSE");
                log.warn("⚠️ Tension basse sur compteur {}: {}V (seuil: {}V)",
                        meter.getId(), reading.getVoltage(), settings.getVoltageMinThreshold());
            }
            if (reading.getVoltage().compareTo(BigDecimal.valueOf(settings.getVoltageMaxThreshold())) > 0) {
                anomalies.add("TENSION HAUTE");
                log.warn("⚠️ Tension haute sur compteur {}: {}V (seuil: {}V)",
                        meter.getId(), reading.getVoltage(), settings.getVoltageMaxThreshold());
            }
        }

        // Vérifier le facteur de puissance
        if (reading.getPowerFactor() != null) {
            if (reading.getPowerFactor().compareTo(BigDecimal.valueOf(0.8)) < 0) {
                anomalies.add("FACTEUR PUISSANCE FAIBLE");
                log.warn("⚠️ Facteur puissance faible sur compteur {}: {}",
                        meter.getId(), reading.getPowerFactor());
            }
        }

        // Vérifier la fréquence
        if (reading.getFrequency() != null) {
            if (reading.getFrequency().compareTo(BigDecimal.valueOf(49.5)) < 0 ||
                    reading.getFrequency().compareTo(BigDecimal.valueOf(50.5)) > 0) {
                anomalies.add("FRÉQUENCE ANORMALE");
                log.warn("⚠️ Fréquence anormale sur compteur {}: {}Hz",
                        meter.getId(), reading.getFrequency());
            }
        }

        if (!anomalies.isEmpty()) {
            log.warn("🔴 Anomalies détectées sur compteur {}: {}", meter.getId(), anomalies);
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