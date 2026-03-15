package com.cie.hes.service;

import com.cie.hes.dto.response.KpiSnapshotResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.ZoneResponseDTO;

import java.time.Instant;
import java.util.List;

public interface NetworkService {

    NetworkStreamResponseDTO getLatestStream();

    List<NetworkStreamResponseDTO> getStreamHistory(Instant from, Instant to);

    List<NetworkStreamResponseDTO> getLastNStreams(int n);

    KpiSnapshotResponseDTO getLatestKpi();

    List<ZoneResponseDTO> getAllZones();

    ZoneResponseDTO getZone(String name);

    void saveNetworkStream(NetworkStreamResponseDTO dto);

    void saveKpiSnapshot(KpiSnapshotResponseDTO dto);
}
