package com.cie.hes.kafka.consumer;

import com.cie.hes.entity.Transformer;
import com.cie.hes.repository.TransformerRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class TransformerRegistrationConsumer {

    private final TransformerRepository transformerRepository;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "transformer_registration", groupId = "hes-springboot")
    public void receiveTransformerRegistration(Map<String, Object> message) {
        try {
            log.info("📦 Réception de l'enregistrement des transformateurs");

            // Récupérer la liste des transformateurs du message
            List<Map<String, Object>> transformers = (List<Map<String, Object>>) message.get("data");

            if (transformers == null || transformers.isEmpty()) {
                log.warn("⚠️ Aucun transformateur dans le message");
                return;
            }

            log.info("📊 {} transformateurs reçus", transformers.size());

            int saved = 0;
            int skipped = 0;

            for (Map<String, Object> data : transformers) {
                String id = (String) data.get("id");

                // Vérifier si le transformateur existe déjà
                if (!transformerRepository.existsById(id)) {
                    Transformer transformer = Transformer.builder()
                            .id(id)
                            .name((String) data.get("name"))
                            .zone((String) data.get("zone"))
                            .capacityKva((Integer) data.get("capacity_kva"))
                            .voltageHv((String) data.get("voltage_hv"))
                            .voltageLv((String) data.get("voltage_lv"))
                            .metersCount((Integer) data.get("meters_count"))
                            .build();

                    transformerRepository.save(transformer);
                    saved++;
                    log.debug("✅ Transformateur ajouté: {}", id);
                } else {
                    skipped++;
                    log.debug("⏭️ Transformateur déjà existant: {}", id);
                }
            }

            log.info("✅ {} transformateurs enregistrés, {} déjà existants ignorés", saved, skipped);

            // Afficher un résumé par zone
            log.info("📋 Résumé par zone:");
            transformerRepository.findAll().stream()
                    .map(Transformer::getZone)
                    .distinct()
                    .forEach(zone -> {
                        long count = transformerRepository.findAll().stream()
                                .filter(t -> zone.equals(t.getZone()))
                                .count();
                        log.info("   - {} : {} transformateurs", zone, count);
                    });

        } catch (Exception e) {
            log.error("❌ Erreur lors de l'enregistrement des transformateurs", e);
        }
    }
}
