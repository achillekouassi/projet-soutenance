package com.cie.hes.repository;

import com.cie.hes.entity.TransformerReading;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TransformerReadingRepository extends JpaRepository<TransformerReading, UUID> {

    Page<TransformerReading> findByTransformerIdOrderByRecordedAtDesc(String transformerId, Pageable pageable);

    Optional<TransformerReading> findTopByTransformerIdOrderByRecordedAtDesc(String transformerId);

    List<TransformerReading> findByTransformerIdAndRecordedAtBetweenOrderByRecordedAtDesc(
            String transformerId, Instant from, Instant to);

    @Query("SELECT tr FROM TransformerReading tr WHERE tr.recordedAt >= :since ORDER BY tr.recordedAt DESC")
    List<TransformerReading> findRecentReadings(@Param("since") Instant since);

    @Query("SELECT tr FROM TransformerReading tr WHERE tr.status = :status ORDER BY tr.recordedAt DESC")
    List<TransformerReading> findByStatus(@Param("status") String status, Pageable pageable);

    @Query("""
        SELECT tr FROM TransformerReading tr
        WHERE tr.transformer.id = :trId
        AND tr.recordedAt = (
            SELECT MAX(tr2.recordedAt) FROM TransformerReading tr2
            WHERE tr2.transformer.id = :trId
        )
    """)
    Optional<TransformerReading> findLatestByTransformerId(@Param("trId") String transformerId);
}
