package com.cie.hes.service.impl;

import com.cie.hes.entity.SystemSettings;
import com.cie.hes.repository.SystemSettingsRepository;
import com.cie.hes.service.SystemSettingsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SystemSettingsServiceImpl implements SystemSettingsService {

    private final SystemSettingsRepository settingsRepository;

    @Override
    @Transactional(readOnly = true)
    public SystemSettings getSettings() {
        return settingsRepository.findAll()
                .stream()
                .findFirst()
                .orElse(null);  // Retourne null si pas de configuration
    }

    @Override
    @Transactional
    public SystemSettings getOrCreateSettings() {
        SystemSettings settings = getSettings();
        if (settings == null) {
            log.info("📝 Création des paramètres système par défaut...");
            settings = new SystemSettings();
            settings = settingsRepository.save(settings);
            log.info("✅ Paramètres système créés avec succès");
        }
        return settings;
    }

    @Override
    @Transactional
    public SystemSettings updateSettings(SystemSettings newSettings) {
        SystemSettings existing = getOrCreateSettings();  // Utilise getOrCreate pour être sûr

        existing.setTransformerOverloadThreshold(newSettings.getTransformerOverloadThreshold());
        existing.setImbalanceThreshold(newSettings.getImbalanceThreshold());
        existing.setVoltageMinThreshold(newSettings.getVoltageMinThreshold());
        existing.setVoltageMaxThreshold(newSettings.getVoltageMaxThreshold());
        existing.setKafkaBroker(newSettings.getKafkaBroker());
        existing.setMqttBroker(newSettings.getMqttBroker());
        existing.setRefreshInterval(newSettings.getRefreshInterval());
        existing.setSessionTimeout(newSettings.getSessionTimeout());
        existing.setMaxLoginAttempts(newSettings.getMaxLoginAttempts());
        existing.setDataRetentionDays(newSettings.getDataRetentionDays());
        existing.setBackupTime(newSettings.getBackupTime());

        return settingsRepository.save(existing);
    }
}