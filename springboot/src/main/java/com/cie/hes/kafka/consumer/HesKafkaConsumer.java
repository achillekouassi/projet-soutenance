package com.cie.hes.kafka.consumer;

import com.cie.hes.dto.response.AlertResponseDTO;
import com.cie.hes.dto.response.MeterReadingResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.TransformerReadingResponseDTO;
import com.cie.hes.service.AlertService;
import com.cie.hes.service.MeterService;
import com.cie.hes.service.NetworkService;
import com.cie.hes.service.TransformerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class HesKafkaConsumer {

    private final MeterService meterService;
    private final TransformerService transformerService;
    private final AlertService alertService;
    private final NetworkService networkService;
    private final SimpMessagingTemplate websocket;

    // ─── Utilitaire ──────────────────────────────────────────────────────────

    private BigDecimal toBD(Object value) {
        return value != null ? new BigDecimal(value.toString()) : null;
    }

    private Instant toInstant(Object value) {
        return value != null ? Instant.parse(value.toString()) : Instant.now();
    }

    private String toStr(Object value) {
        return value != null ? value.toString() : null;
    }

    // ─── Lectures compteurs ──────────────────────────────────────────────────

    @KafkaListener(topics = "${kafka.topics.meter-readings}", groupId = "hes-springboot")
    public void onMeterReading(Map<String, Object> msg) {
        try {
            MeterReadingResponseDTO dto = MeterReadingResponseDTO.builder()
                    .meterId(toStr(msg.get("meter_id")))
                    .recordedAt(toInstant(msg.get("recorded_at")))
                    .voltage(toBD(msg.get("voltage")))
                    .currentAmp(toBD(msg.get("current_amp")))
                    .powerKw(toBD(msg.get("power_kw")))
                    .energyKwh(toBD(msg.get("energy_kwh")))
                    .powerFactor(toBD(msg.get("power_factor")))
                    .frequency(toBD(msg.get("frequency")))
                    .build();

            meterService.saveReading(dto);
            websocket.convertAndSend("/topic/meter-readings", dto);
            log.debug("Compteur {} → {}V {}kW", dto.getMeterId(), dto.getVoltage(), dto.getPowerKw());
        } catch (Exception e) {
            log.error("Erreur traitement lecture compteur: {}", e.getMessage());
        }
    }

    // ─── Mesures transformateurs ─────────────────────────────────────────────

    @KafkaListener(topics = "${kafka.topics.transformer-load}", groupId = "hes-springboot")
    public void onTransformerReading(Map<String, Object> msg) {
        try {
            TransformerReadingResponseDTO dto = TransformerReadingResponseDTO.builder()
                    .transformerId(toStr(msg.get("transformer_id")))
                    .transformerName(toStr(msg.get("name")))
                    .zone(toStr(msg.get("zone")))
                    .recordedAt(toInstant(msg.get("recorded_at")))
                    .loadPct(toBD(msg.get("load_pct")))
                    .voltageV(toBD(msg.get("voltage_v")))
                    .phaseAAmp(toBD(msg.get("phase_a_amp")))
                    .phaseBAmp(toBD(msg.get("phase_b_amp")))
                    .phaseCAmp(toBD(msg.get("phase_c_amp")))
                    .imbalancePct(toBD(msg.get("imbalance_pct")))
                    .status(toStr(msg.get("status")))
                    .build();

            transformerService.saveReading(dto);
            websocket.convertAndSend("/topic/transformer-load", dto);
            log.debug("TR {} → charge={}% statut={}", dto.getTransformerId(), dto.getLoadPct(), dto.getStatus());
        } catch (Exception e) {
            log.error("Erreur traitement mesure transformateur: {}", e.getMessage());
        }
    }

    // ─── Alertes ─────────────────────────────────────────────────────────────

    @KafkaListener(topics = "${kafka.topics.alerts}", groupId = "hes-springboot")
    public void onAlert(Map<String, Object> msg) {
        try {
            AlertResponseDTO dto = AlertResponseDTO.builder()
                    .id(toStr(msg.get("id")))
                    .alertType(toStr(msg.get("alert_type")))
                    .category(toStr(msg.get("category")))
                    .message(toStr(msg.get("message")))
                    .zone(toStr(msg.get("zone")))
                    .transformerId(toStr(msg.get("transformer_id")))
                    .meterId(toStr(msg.get("meter_id")))
                    .createdAt(toInstant(msg.get("created_at")))
                    .acknowledged(false)
                    .resolved(false)
                    .build();

            alertService.saveAlert(dto);
            websocket.convertAndSend("/topic/alerts", dto);
            log.warn("🚨 Alerte reçue [{}]: {}", dto.getAlertType(), dto.getMessage());
        } catch (Exception e) {
            log.error("Erreur traitement alerte: {}", e.getMessage());
        }
    }

    // ─── Flux réseau ─────────────────────────────────────────────────────────

    @KafkaListener(topics = "${kafka.topics.network-stream}", groupId = "hes-springboot")
    public void onNetworkStream(Map<String, Object> msg) {
        try {
            NetworkStreamResponseDTO dto = NetworkStreamResponseDTO.builder()
                    .recordedAt(toInstant(msg.get("recorded_at")))
                    .injectionKw(toBD(msg.get("injection_kw")))
                    .consumptionKw(toBD(msg.get("consumption_kw")))
                    .lossesKw(toBD(msg.get("losses_kw")))
                    .avgVoltageV(toBD(msg.get("avg_voltage_v")))
                    .lossRatePct(toBD(msg.get("loss_rate_pct")))
                    .build();

            networkService.saveNetworkStream(dto);
            websocket.convertAndSend("/topic/network-stream", dto);
            log.debug("Flux réseau → inj={}kW conso={}kW pertes={}%",
                    dto.getInjectionKw(), dto.getConsumptionKw(), dto.getLossRatePct());
        } catch (Exception e) {
            log.error("Erreur traitement flux réseau: {}", e.getMessage());
        }
    }
}