package com.cie.hes.repository;

import com.cie.hes.entity.KpiSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface KpiSnapshotRepository extends JpaRepository<KpiSnapshot, UUID> {
    Optional<KpiSnapshot> findTopByOrderByRecordedAtDesc();
}
