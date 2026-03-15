package com.cie.hes.service;


import com.cie.hes.entity.SystemSettings;
import com.cie.hes.entity.SystemSettings;

public interface SystemSettingsService {
    SystemSettings getSettings();           // Lecture seule (peut retourner null)
    SystemSettings getOrCreateSettings();   // Retourne ou crée les paramètres
    SystemSettings updateSettings(SystemSettings settings);
}
