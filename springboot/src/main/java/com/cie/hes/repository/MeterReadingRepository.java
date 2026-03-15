package com.cie.hes.repository;

import com.cie.hes.entity.MeterReading;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MeterReadingRepository extends JpaRepository<MeterReading, UUID> {

    Optional<MeterReading> findTopByMeterIdOrderByRecordedAtDesc(String meterId);

    List<MeterReading> findTop5ByMeterIdOrderByRecordedAtDesc(String meterId);  // ← AJOUTER

    List<MeterReading> findTop10ByMeterIdOrderByRecordedAtDesc(String meterId); // ← AJOUTER

    Page<MeterReading> findByMeterIdOrderByRecordedAtDesc(String meterId, Pageable pageable);

    List<MeterReading> findByMeterIdAndRecordedAtBetweenOrderByRecordedAtDesc(
            String meterId, Instant from, Instant to);
}