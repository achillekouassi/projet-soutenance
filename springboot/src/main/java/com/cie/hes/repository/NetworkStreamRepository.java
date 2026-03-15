package com.cie.hes.repository;

import com.cie.hes.entity.NetworkStream;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface NetworkStreamRepository extends JpaRepository<NetworkStream, UUID> {

    Optional<NetworkStream> findTopByOrderByRecordedAtDesc();

    List<NetworkStream> findByRecordedAtBetweenOrderByRecordedAtDesc(Instant from, Instant to);

    List<NetworkStream> findByOrderByRecordedAtDesc(Pageable pageable);
}
