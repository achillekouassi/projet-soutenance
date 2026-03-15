package com.cie.hes.mapper;

import com.cie.hes.dto.response.KpiSnapshotResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.ZoneResponseDTO;
import com.cie.hes.entity.KpiSnapshot;
import com.cie.hes.entity.NetworkStream;
import com.cie.hes.entity.Zone;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface NetworkMapper {
    NetworkStreamResponseDTO toStreamDTO(NetworkStream stream);
    KpiSnapshotResponseDTO toKpiDTO(KpiSnapshot kpi);
    ZoneResponseDTO toZoneDTO(Zone zone);
}
