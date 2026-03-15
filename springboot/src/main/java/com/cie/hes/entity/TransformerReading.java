package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "transformer_readings",
       indexes = {
           @Index(name = "idx_tr_readings_tr_time",
                  columnList = "transformer_id, recorded_at DESC")
       })
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class TransformerReading {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transformer_id", nullable = false)
    @ToString.Exclude
    private Transformer transformer;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    @Column(name = "load_pct", precision = 5, scale = 2)
    private BigDecimal loadPct;

    @Column(name = "voltage_v", precision = 6, scale = 2)
    private BigDecimal voltageV;

    @Column(name = "phase_a_amp", precision = 6, scale = 2)
    private BigDecimal phaseAAmp;

    @Column(name = "phase_b_amp", precision = 6, scale = 2)
    private BigDecimal phaseBAmp;

    @Column(name = "phase_c_amp", precision = 6, scale = 2)
    private BigDecimal phaseCAmp;

    @Column(name = "imbalance_pct", precision = 5, scale = 2)
    private BigDecimal imbalancePct;

    @Column(name = "status", length = 20)
    private String status;
}
