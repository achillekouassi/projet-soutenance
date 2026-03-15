package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "zones")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "name")
public class Zone {

    @Id
    @Column(name = "name", length = 50)
    private String name;

    @Column(name = "load_pct", precision = 5, scale = 2)
    private BigDecimal loadPct;

    @Column(name = "meters_count")
    private Integer metersCount;

    @Column(name = "loss_pct", precision = 5, scale = 2)
    private BigDecimal lossPct;

    @Column(name = "updated_at")
    private Instant updatedAt;
}
