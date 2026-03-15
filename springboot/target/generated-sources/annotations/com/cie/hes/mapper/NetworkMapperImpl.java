package com.cie.hes.mapper;

import com.cie.hes.dto.response.KpiSnapshotResponseDTO;
import com.cie.hes.dto.response.NetworkStreamResponseDTO;
import com.cie.hes.dto.response.ZoneResponseDTO;
import com.cie.hes.entity.KpiSnapshot;
import com.cie.hes.entity.NetworkStream;
import com.cie.hes.entity.Zone;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-03-10T12:07:05+0100",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Amazon.com Inc.)"
)
@Component
public class NetworkMapperImpl implements NetworkMapper {

    @Override
    public NetworkStreamResponseDTO toStreamDTO(NetworkStream stream) {
        if ( stream == null ) {
            return null;
        }

        NetworkStreamResponseDTO.NetworkStreamResponseDTOBuilder networkStreamResponseDTO = NetworkStreamResponseDTO.builder();

        networkStreamResponseDTO.id( stream.getId() );
        networkStreamResponseDTO.recordedAt( stream.getRecordedAt() );
        networkStreamResponseDTO.injectionKw( stream.getInjectionKw() );
        networkStreamResponseDTO.consumptionKw( stream.getConsumptionKw() );
        networkStreamResponseDTO.lossesKw( stream.getLossesKw() );
        networkStreamResponseDTO.avgVoltageV( stream.getAvgVoltageV() );
        networkStreamResponseDTO.lossRatePct( stream.getLossRatePct() );

        return networkStreamResponseDTO.build();
    }

    @Override
    public KpiSnapshotResponseDTO toKpiDTO(KpiSnapshot kpi) {
        if ( kpi == null ) {
            return null;
        }

        KpiSnapshotResponseDTO.KpiSnapshotResponseDTOBuilder kpiSnapshotResponseDTO = KpiSnapshotResponseDTO.builder();

        kpiSnapshotResponseDTO.id( kpi.getId() );
        kpiSnapshotResponseDTO.recordedAt( kpi.getRecordedAt() );
        kpiSnapshotResponseDTO.totalMeters( kpi.getTotalMeters() );
        kpiSnapshotResponseDTO.activeTransformers( kpi.getActiveTransformers() );
        kpiSnapshotResponseDTO.criticalAlerts( kpi.getCriticalAlerts() );
        kpiSnapshotResponseDTO.warningAlerts( kpi.getWarningAlerts() );
        kpiSnapshotResponseDTO.networkLossPct( kpi.getNetworkLossPct() );
        kpiSnapshotResponseDTO.avgVoltageV( kpi.getAvgVoltageV() );
        kpiSnapshotResponseDTO.imbalanceRatePct( kpi.getImbalanceRatePct() );
        kpiSnapshotResponseDTO.overloadedTrPct( kpi.getOverloadedTrPct() );

        return kpiSnapshotResponseDTO.build();
    }

    @Override
    public ZoneResponseDTO toZoneDTO(Zone zone) {
        if ( zone == null ) {
            return null;
        }

        ZoneResponseDTO.ZoneResponseDTOBuilder zoneResponseDTO = ZoneResponseDTO.builder();

        zoneResponseDTO.name( zone.getName() );
        zoneResponseDTO.loadPct( zone.getLoadPct() );
        zoneResponseDTO.metersCount( zone.getMetersCount() );
        zoneResponseDTO.lossPct( zone.getLossPct() );
        zoneResponseDTO.updatedAt( zone.getUpdatedAt() );

        return zoneResponseDTO.build();
    }
}
