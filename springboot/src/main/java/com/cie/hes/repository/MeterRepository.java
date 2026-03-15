package com.cie.hes.repository;

import com.cie.hes.entity.Meter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MeterRepository extends JpaRepository<Meter, String> {
    List<Meter> findByZone(String zone);
    List<Meter> findByTransformerId(String transformerId);
    List<Meter> findByIsActiveTrue();
    long countByZone(String zone);

}
