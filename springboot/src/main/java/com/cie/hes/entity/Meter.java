package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "meters")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Meter {

    @Id
    @Column(name = "id", length = 20)
    private String id;

    @Column(name = "zone", nullable = false, length = 50)
    private String zone;

    @Column(name = "transformer_id", length = 20)
    private String transformerId;

    @Column(name = "installed_at")
    private Instant installedAt;

    @Column(name = "is_active")
    private Boolean isActive;

    @OneToMany(mappedBy = "meter", fetch = FetchType.LAZY)
    @ToString.Exclude
    private List<MeterReading> readings;
}
