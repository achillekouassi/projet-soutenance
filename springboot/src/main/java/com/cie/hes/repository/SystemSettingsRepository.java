package com.cie.hes.repository;


import com.cie.hes.entity.SystemSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SystemSettingsRepository extends JpaRepository<SystemSettings, Long> {
    // Il n'y aura qu'une seule ligne dans cette table
}
