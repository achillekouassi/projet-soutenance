package com.cie.hes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "transformers")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Transformer {

    @Id
    @Column(name = "id", length = 20)
    private String id;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "zone", nullable = false, length = 50)
    private String zone;

    @Column(name = "capacity_kva", nullable = false)
    private Integer capacityKva;

    @Column(name = "voltage_hv", length = 20)
    private String voltageHv;

    @Column(name = "voltage_lv", length = 20)
    private String voltageLv;

    @Column(name = "meters_count")
    private Integer metersCount;

    @Column(name = "installed_at")
    private Instant installedAt;

    // NOUVEAUX CHAMPS POUR LA CARTE - SANS precision/scale
    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @OneToMany(mappedBy = "transformer", fetch = FetchType.LAZY)
    @ToString.Exclude
    private List<TransformerReading> readings;
}