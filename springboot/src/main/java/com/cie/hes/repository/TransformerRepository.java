package com.cie.hes.repository;

import com.cie.hes.entity.Transformer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransformerRepository extends JpaRepository<Transformer, String> {
    List<Transformer> findByZone(String zone);

    @Query("SELECT COUNT(DISTINCT r.transformer.id) FROM TransformerReading r WHERE r.loadPct > :threshold")
    long countTransformersWithLoadGreaterThan(@Param("threshold") int threshold);
}
