package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "kpi_snapshots")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class KpiSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    @Column(name = "total_meters")
    private Integer totalMeters;

    @Column(name = "active_transformers")
    private Integer activeTransformers;

    @Column(name = "critical_alerts")
    private Integer criticalAlerts;

    @Column(name = "warning_alerts")
    private Integer warningAlerts;

    @Column(name = "network_loss_pct", precision = 5, scale = 2)
    private BigDecimal networkLossPct;

    @Column(name = "avg_voltage_v", precision = 6, scale = 2)
    private BigDecimal avgVoltageV;

    @Column(name = "imbalance_rate_pct", precision = 5, scale = 2)
    private BigDecimal imbalanceRatePct;

    @Column(name = "overloaded_tr_pct", precision = 5, scale = 2)
    private BigDecimal overloadedTrPct;
}
