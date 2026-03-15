package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "alerts",
       indexes = {
           @Index(name = "idx_alerts_type_time", columnList = "alert_type, created_at DESC"),
           @Index(name = "idx_alerts_ack",       columnList = "acknowledged, created_at DESC")
       })
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Alert {

    @Id
    @Column(name = "id", length = 20)
    private String id;

    @Column(name = "alert_type", nullable = false, length = 20)
    private String alertType;

    @Column(name = "category", length = 50)
    private String category;

    @Column(name = "message", nullable = false)
    private String message;

    @Column(name = "zone", length = 50)
    private String zone;

    @Column(name = "transformer_id", length = 20)
    private String transformerId;

    @Column(name = "meter_id", length = 20)
    private String meterId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "acknowledged")
    @Builder.Default
    private Boolean acknowledged = false;

    @Column(name = "acknowledged_at")
    private Instant acknowledgedAt;

    @Column(name = "acknowledged_by", length = 100)
    private String acknowledgedBy;

    @Column(name = "resolved")
    @Builder.Default
    private Boolean resolved = false;

    @Column(name = "resolved_at")
    private Instant resolvedAt;
}
