package com.cie.hes.repository;

import com.cie.hes.entity.Alert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertRepository extends JpaRepository<Alert, String> {

    Page<Alert> findByOrderByCreatedAtDesc(Pageable pageable);

    Page<Alert> findByAlertTypeOrderByCreatedAtDesc(String alertType, Pageable pageable);

    List<Alert> findByAcknowledgedFalseOrderByCreatedAtDesc();

    long countByAlertTypeAndAcknowledgedFalse(String alertType);

    long countByAcknowledgedFalse();

    Page<Alert> findByZoneOrderByCreatedAtDesc(String zone, Pageable pageable);

    Page<Alert> findByTransformerIdOrderByCreatedAtDesc(String transformerId, Pageable pageable);

    @Modifying
    @Query("UPDATE Alert a SET a.acknowledged = true, a.acknowledgedAt = CURRENT_TIMESTAMP, " +
           "a.acknowledgedBy = :user WHERE a.acknowledged = false")
    int acknowledgeAll(@Param("user") String user);
}
