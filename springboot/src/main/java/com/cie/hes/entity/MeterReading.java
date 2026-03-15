package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "meter_readings",
       indexes = {
           @Index(name = "idx_meter_readings_meter_time",
                  columnList = "meter_id, recorded_at DESC")
       })
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class MeterReading {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meter_id", nullable = false)
    @ToString.Exclude
    private Meter meter;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    @Column(name = "voltage", precision = 6, scale = 2)
    private BigDecimal voltage;

    @Column(name = "current_amp", precision = 6, scale = 2)
    private BigDecimal currentAmp;

    @Column(name = "power_kw", precision = 8, scale = 3)
    private BigDecimal powerKw;

    @Column(name = "energy_kwh", precision = 10, scale = 3)
    private BigDecimal energyKwh;

    @Column(name = "power_factor", precision = 4, scale = 3)
    private BigDecimal powerFactor;

    @Column(name = "frequency", precision = 5, scale = 2)
    private BigDecimal frequency;
}
