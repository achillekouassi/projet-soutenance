package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "network_stream",
       indexes = {
           @Index(name = "idx_network_stream_time", columnList = "recorded_at DESC")
       })
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class NetworkStream {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    @Column(name = "injection_kw", precision = 10, scale = 2)
    private BigDecimal injectionKw;

    @Column(name = "consumption_kw", precision = 10, scale = 2)
    private BigDecimal consumptionKw;

    @Column(name = "losses_kw", precision = 8, scale = 2)
    private BigDecimal lossesKw;

    @Column(name = "avg_voltage_v", precision = 6, scale = 2)
    private BigDecimal avgVoltageV;

    @Column(name = "loss_rate_pct", precision = 5, scale = 2)
    private BigDecimal lossRatePct;
}
