package com.cie.hes.service.impl;

import com.cie.hes.dto.response.KpiSnapshotResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.ZoneResponseDTO;
import com.cie.hes.entity.KpiSnapshot;
import com.cie.hes.entity.NetworkStream;
import com.cie.hes.entity.SystemSettings;
import com.cie.hes.exception.ResourceNotFoundException;
import com.cie.hes.mapper.NetworkMapper;
import com.cie.hes.repository.*;
import com.cie.hes.service.NetworkService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class NetworkServiceImpl implements NetworkService {

    private final NetworkStreamRepository streamRepository;
    private final KpiSnapshotRepository kpiRepository;
    private final ZoneRepository zoneRepository;
    private final TransformerRepository transformerRepository;  // ← AJOUTER
    private final MeterRepository meterRepository;              // ← AJOUTER
    private final AlertRepository alertRepository;              // ← AJOUTER
    private final NetworkMapper mapper;
    private final SystemSettingsRepository settingsRepository;

    @Override
    public NetworkStreamResponseDTO getLatestStream() {
        return streamRepository.findTopByOrderByRecordedAtDesc()
                .map(mapper::toStreamDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Flux réseau", "latest"));
    }

    @Override
    public List<NetworkStreamResponseDTO> getStreamHistory(Instant from, Instant to) {
        return streamRepository.findByRecordedAtBetweenOrderByRecordedAtDesc(from, to)
                .stream().map(mapper::toStreamDTO).toList();
    }

    @Override
    public List<NetworkStreamResponseDTO> getLastNStreams(int n) {
        return streamRepository.findByOrderByRecordedAtDesc(PageRequest.of(0, n))
                .stream().map(mapper::toStreamDTO).toList();
    }

    @Override
    public KpiSnapshotResponseDTO getLatestKpi() {
        SystemSettings settings = getSettings();

        // 1. Essayer de récupérer le dernier KPI existant
        Optional<KpiSnapshot> recentKpi = kpiRepository.findTopByOrderByRecordedAtDesc()
                .filter(kpi -> kpi.getRecordedAt().isAfter(Instant.now().minus(settings.getRefreshInterval(), ChronoUnit.SECONDS)));

        if (recentKpi.isPresent()) {
            log.debug("KPI récent trouvé: {}", recentKpi.get().getRecordedAt());
            return mapper.toKpiDTO(recentKpi.get());
        }

        // 2. Vérifier s'il y a des données avant de calculer
        long streamCount = streamRepository.count();

        // S'IL N'Y A PAS DE DONNÉES, RETOURNER UN KPI À ZÉRO
        if (streamCount == 0) {
            log.info("⚠️ Pas de données en base - Retour KPI à zéro");
            return KpiSnapshotResponseDTO.builder()
                    .recordedAt(Instant.now())
                    .totalMeters(0)
                    .activeTransformers(0)
                    .criticalAlerts(0)
                    .warningAlerts(0)
                    .networkLossPct(BigDecimal.ZERO)
                    .avgVoltageV(BigDecimal.ZERO)
                    .imbalanceRatePct(BigDecimal.ZERO)
                    .overloadedTrPct(BigDecimal.ZERO)
                    .build();
        }

        // 3. Calculer un nouveau KPI seulement si des données existent
        log.info("Calcul des KPI à partir des données existantes...");
        KpiSnapshot calculatedKpi = calculateAndSaveKpi(settings);

        return mapper.toKpiDTO(calculatedKpi);
    }

    /**
     * Calcule un nouveau KPI à partir des données disponibles et le sauvegarde
     */
    @Transactional
    protected KpiSnapshot calculateAndSaveKpi(SystemSettings settings) {
        try {
            Instant now = Instant.now();
            Instant last24h = now.minus(24, ChronoUnit.HOURS);

            // Récupérer les données des dernières 24h
            List<NetworkStream> last24hData = streamRepository
                    .findByRecordedAtBetweenOrderByRecordedAtDesc(last24h, now);

            // Initialiser les valeurs
            BigDecimal networkLossPct = BigDecimal.ZERO;
            BigDecimal avgVoltageV = BigDecimal.ZERO;
            BigDecimal imbalanceRatePct = BigDecimal.ZERO;
            BigDecimal overloadedTrPct = BigDecimal.ZERO;

            if (!last24hData.isEmpty()) {
                // Calculer la moyenne des pertes
                BigDecimal totalLosses = last24hData.stream()
                        .map(NetworkStream::getLossesKw)
                        .filter(java.util.Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                BigDecimal totalInjection = last24hData.stream()
                        .map(NetworkStream::getInjectionKw)
                        .filter(java.util.Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                if (totalInjection.compareTo(BigDecimal.ZERO) > 0) {
                    networkLossPct = totalLosses.multiply(BigDecimal.valueOf(100))
                            .divide(totalInjection, 2, RoundingMode.HALF_UP);
                }

                // Calculer la moyenne des tensions
                avgVoltageV = last24hData.stream()
                        .map(NetworkStream::getAvgVoltageV)
                        .filter(java.util.Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(last24hData.size()), 2, RoundingMode.HALF_UP);

                // Calculer le déséquilibre moyen
                imbalanceRatePct = last24hData.stream()
                        .map(NetworkStream::getLossRatePct)
                        .filter(java.util.Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(last24hData.size()), 2, RoundingMode.HALF_UP);
            }

            // CORRECTION : Utiliser les vraies données des repositories
            long transformerCount = transformerRepository.count();  // ← VRAI nombre
            long meterCount = meterRepository.count();              // ← VRAI nombre
            long criticalAlerts = alertRepository.countByAlertTypeAndAcknowledgedFalse("critical");
            long warningAlerts = alertRepository.countByAlertTypeAndAcknowledgedFalse("warning");

            // Calculer le pourcentage de transformateurs en surcharge
            if (transformerCount > 0) {
                long overloadedCount = transformerRepository.countTransformersWithLoadGreaterThan(settings.getTransformerOverloadThreshold());
                overloadedTrPct = BigDecimal.valueOf(overloadedCount * 100.0 / transformerCount)
                        .setScale(2, RoundingMode.HALF_UP);
            }

            // Créer et sauvegarder le nouveau KPI avec les vraies valeurs
            KpiSnapshot kpi = KpiSnapshot.builder()
                    .recordedAt(now)
                    .totalMeters((int) meterCount)
                    .activeTransformers((int) transformerCount)
                    .criticalAlerts((int) criticalAlerts)
                    .warningAlerts((int) warningAlerts)
                    .networkLossPct(networkLossPct)
                    .avgVoltageV(avgVoltageV)
                    .imbalanceRatePct(imbalanceRatePct)
                    .overloadedTrPct(overloadedTrPct)
                    .build();

            KpiSnapshot savedKpi = kpiRepository.save(kpi);
            log.info("✅ Nouveau KPI calculé: {} transformateurs, {} compteurs, {} alertes critiques",
                    transformerCount, meterCount, criticalAlerts);

            return savedKpi;

        } catch (Exception e) {
            log.error("❌ Erreur lors du calcul des KPI: {}", e.getMessage(), e);
            return null;
        }
    }

    @Override
    public List<ZoneResponseDTO> getAllZones() {
        List<ZoneResponseDTO> zones = zoneRepository.findAll().stream()
                .map(mapper::toZoneDTO)
                .toList();

        if (zones.isEmpty()) {
            log.warn("Aucune zone trouvée en base de données");
        }

        return zones;
    }

    @Override
    public ZoneResponseDTO getZone(String name) {
        return zoneRepository.findById(name)
                .map(mapper::toZoneDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Zone", name));
    }

    @Override
    @Transactional
    public void saveNetworkStream(NetworkStreamResponseDTO dto) {
        SystemSettings settings = getSettings();

        NetworkStream stream = NetworkStream.builder()
                .recordedAt(dto.getRecordedAt() != null ? dto.getRecordedAt() : Instant.now())
                .injectionKw(dto.getInjectionKw())
                .consumptionKw(dto.getConsumptionKw())
                .lossesKw(dto.getLossesKw())
                .avgVoltageV(dto.getAvgVoltageV())
                .lossRatePct(dto.getLossRatePct())
                .build();

        streamRepository.save(stream);

        // Vérifier les anomalies réseau
        checkNetworkAnomalies(stream, settings);

        log.debug("Flux réseau sauvegardé: inj={}kW, conso={}kW",
                dto.getInjectionKw(), dto.getConsumptionKw());
    }

    @Override
    @Transactional
    public void saveKpiSnapshot(KpiSnapshotResponseDTO dto) {
        KpiSnapshot kpi = KpiSnapshot.builder()
                .recordedAt(dto.getRecordedAt() != null ? dto.getRecordedAt() : Instant.now())
                .totalMeters(dto.getTotalMeters())
                .activeTransformers(dto.getActiveTransformers())
                .criticalAlerts(dto.getCriticalAlerts())
                .warningAlerts(dto.getWarningAlerts())
                .networkLossPct(dto.getNetworkLossPct())
                .avgVoltageV(dto.getAvgVoltageV())
                .imbalanceRatePct(dto.getImbalanceRatePct())
                .overloadedTrPct(dto.getOverloadedTrPct())
                .build();

        kpiRepository.save(kpi);
        log.debug("KPI snapshot sauvegardé: pertes={}%", dto.getNetworkLossPct());
    }

    /**
     * Vérifie les anomalies sur le flux réseau
     */
    private void checkNetworkAnomalies(NetworkStream stream, SystemSettings settings) {
        List<String> anomalies = new java.util.ArrayList<>();

        // Vérifier la tension
        if (stream.getAvgVoltageV() != null) {
            if (stream.getAvgVoltageV().compareTo(BigDecimal.valueOf(settings.getVoltageMinThreshold())) < 0) {
                anomalies.add("TENSION RÉSEAU BASSE");
                log.warn("⚠️ Tension réseau basse: {}V (seuil: {}V)",
                        stream.getAvgVoltageV(), settings.getVoltageMinThreshold());
            }
            if (stream.getAvgVoltageV().compareTo(BigDecimal.valueOf(settings.getVoltageMaxThreshold())) > 0) {
                anomalies.add("TENSION RÉSEAU HAUTE");
                log.warn("⚠️ Tension réseau haute: {}V (seuil: {}V)",
                        stream.getAvgVoltageV(), settings.getVoltageMaxThreshold());
            }
        }

        // Vérifier le taux de pertes
        if (stream.getLossRatePct() != null) {
            if (stream.getLossRatePct().compareTo(BigDecimal.valueOf(10)) > 0) {
                anomalies.add("PERTES ÉLEVÉES");
                log.warn("⚠️ Pertes réseau élevées: {}%", stream.getLossRatePct());
            }
        }

        if (!anomalies.isEmpty()) {
            log.warn("🔴 Anomalies réseau détectées: {}", anomalies);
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