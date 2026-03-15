package com.cie.hes.entity;


import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "system_settings")
@Data
public class SystemSettings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Seuils d'alerte
    @Column(name = "transformer_overload_threshold")
    private Integer transformerOverloadThreshold = 90;

    @Column(name = "imbalance_threshold")
    private Integer imbalanceThreshold = 20;

    @Column(name = "voltage_min_threshold")
    private Integer voltageMinThreshold = 207;

    @Column(name = "voltage_max_threshold")
    private Integer voltageMaxThreshold = 253;

    // Configuration réseau
    @Column(name = "kafka_broker")
    private String kafkaBroker = "kafka.cie.ci:9092";

    @Column(name = "mqtt_broker")
    private String mqttBroker = "mqtt.cie.ci:1883";

    @Column(name = "refresh_interval")
    private Integer refreshInterval = 2;

    // Sécurité
    @Column(name = "session_timeout")
    private Integer sessionTimeout = 30;

    @Column(name = "max_login_attempts")
    private Integer maxLoginAttempts = 5;

    // Base de données
    @Column(name = "data_retention_days")
    private Integer dataRetentionDays = 30;

    @Column(name = "backup_time")
    private String backupTime = "02:00";

    @Column(name = "updated_at")
    private java.time.Instant updatedAt;

    @PreUpdate
    @PrePersist
    public void updateTimestamp() {
        updatedAt = java.time.Instant.now();
    }
}