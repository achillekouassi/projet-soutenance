"""
Gestionnaire PostgreSQL — connexion, création des tables, insertions
"""

import asyncpg
import logging
from typing import Any, Dict, List
from config import HESConfig

logger = logging.getLogger("HES.Database")


class DatabaseManager:
    def __init__(self, config: HESConfig):
        self.config = config
        self.pool: asyncpg.Pool = None

    async def connect(self):
        self.pool = await asyncpg.create_pool(
            dsn=self.config.pg_dsn,
            min_size=self.config.PG_POOL_MIN,
            max_size=self.config.PG_POOL_MAX,
            command_timeout=30,
        )
        logger.info(f"Pool PostgreSQL créé ({self.config.PG_HOST}:{self.config.PG_PORT}/{self.config.PG_DB})")

    async def create_tables(self):
        """Crée toutes les tables si elles n'existent pas."""
        async with self.pool.acquire() as conn:
            await conn.execute("""
                -- Extension pour UUID
                CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

                -- ─── Compteurs (AMI meters) ───────────────────────────────────
                CREATE TABLE IF NOT EXISTS meters (
                    id              VARCHAR(20) PRIMARY KEY,
                    zone            VARCHAR(50) NOT NULL,
                    transformer_id  VARCHAR(20),
                    installed_at    TIMESTAMPTZ DEFAULT NOW(),
                    is_active       BOOLEAN DEFAULT TRUE
                );

                -- ─── Lectures compteurs (time-series) ────────────────────────
                CREATE TABLE IF NOT EXISTS meter_readings (
                    id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
                    meter_id        VARCHAR(20) NOT NULL,
                    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    voltage         NUMERIC(6,2),   -- V
                    current_amp     NUMERIC(6,2),   -- A
                    power_kw        NUMERIC(8,3),   -- kW
                    energy_kwh      NUMERIC(10,3),  -- kWh cumulés
                    power_factor    NUMERIC(4,3),   -- cos φ
                    frequency       NUMERIC(5,2),   -- Hz
                    FOREIGN KEY (meter_id) REFERENCES meters(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_meter_readings_meter_time
                    ON meter_readings (meter_id, recorded_at DESC);

                -- ─── Transformateurs ─────────────────────────────────────────
                CREATE TABLE IF NOT EXISTS transformers (
                    id              VARCHAR(20) PRIMARY KEY,
                    name            VARCHAR(100) NOT NULL,
                    zone            VARCHAR(50) NOT NULL,
                    capacity_kva    INTEGER NOT NULL,
                    voltage_hv      VARCHAR(20),
                    voltage_lv      VARCHAR(20),
                    meters_count    INTEGER DEFAULT 0,
                    installed_at    TIMESTAMPTZ DEFAULT NOW()
                );

                -- ─── Mesures transformateurs (time-series) ───────────────────
                CREATE TABLE IF NOT EXISTS transformer_readings (
                    id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
                    transformer_id  VARCHAR(20) NOT NULL,
                    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    load_pct        NUMERIC(5,2),   -- % charge
                    voltage_v       NUMERIC(6,2),   -- V
                    phase_a_amp     NUMERIC(6,2),   -- A phase A
                    phase_b_amp     NUMERIC(6,2),   -- A phase B
                    phase_c_amp     NUMERIC(6,2),   -- A phase C
                    imbalance_pct   NUMERIC(5,2),   -- % déséquilibre
                    status          VARCHAR(20) DEFAULT 'normal',  -- normal|warning|critical
                    FOREIGN KEY (transformer_id) REFERENCES transformers(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_tr_readings_tr_time
                    ON transformer_readings (transformer_id, recorded_at DESC);

                -- ─── Flux réseau global (streaming) ──────────────────────────
                CREATE TABLE IF NOT EXISTS network_stream (
                    id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
                    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    injection_kw    NUMERIC(10,2),
                    consumption_kw  NUMERIC(10,2),
                    losses_kw       NUMERIC(8,2),
                    avg_voltage_v   NUMERIC(6,2),
                    loss_rate_pct   NUMERIC(5,2)
                );
                CREATE INDEX IF NOT EXISTS idx_network_stream_time
                    ON network_stream (recorded_at DESC);

                -- ─── Alertes ─────────────────────────────────────────────────
                CREATE TABLE IF NOT EXISTS alerts (
                    id              VARCHAR(20) PRIMARY KEY,
                    alert_type      VARCHAR(20) NOT NULL,   -- critical|warning|info
                    category        VARCHAR(50),            -- overload|imbalance|voltage|loss|fraud
                    message         TEXT NOT NULL,
                    zone            VARCHAR(50),
                    transformer_id  VARCHAR(20),
                    meter_id        VARCHAR(20),
                    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    acknowledged    BOOLEAN DEFAULT FALSE,
                    acknowledged_at TIMESTAMPTZ,
                    acknowledged_by VARCHAR(100),
                    resolved        BOOLEAN DEFAULT FALSE,
                    resolved_at     TIMESTAMPTZ
                );
                CREATE INDEX IF NOT EXISTS idx_alerts_type_time
                    ON alerts (alert_type, created_at DESC);
                CREATE INDEX IF NOT EXISTS idx_alerts_ack
                    ON alerts (acknowledged, created_at DESC);

                -- ─── KPI agrégés ─────────────────────────────────────────────
                CREATE TABLE IF NOT EXISTS kpi_snapshots (
                    id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
                    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    total_meters    INTEGER,
                    active_transformers INTEGER,
                    critical_alerts INTEGER,
                    warning_alerts  INTEGER,
                    network_loss_pct NUMERIC(5,2),
                    avg_voltage_v   NUMERIC(6,2),
                    imbalance_rate_pct NUMERIC(5,2),
                    overloaded_tr_pct  NUMERIC(5,2)
                );

                -- ─── Zones ───────────────────────────────────────────────────
                CREATE TABLE IF NOT EXISTS zones (
                    name            VARCHAR(50) PRIMARY KEY,
                    load_pct        NUMERIC(5,2),
                    meters_count    INTEGER,
                    loss_pct        NUMERIC(5,2),
                    updated_at      TIMESTAMPTZ DEFAULT NOW()
                );
            """)
        logger.info("✅ Schéma de base de données créé/vérifié")
        await self._seed_static_data()

    async def _seed_static_data(self):
        """Insère les données de référence (transformateurs, zones, compteurs)."""
        async with self.pool.acquire() as conn:
            # ==================== TRANSFORMATEURS (30 postes) ====================
            transformers = [
                # Abidjan (10 postes)
                ("TR-ABJ-01", "Poste Source Abobo", "Abidjan", 2000, "90kV", "33kV", 3420),
                ("TR-ABJ-02", "Poste Source Yopougon", "Abidjan", 2500, "90kV", "33kV", 5200),
                ("TR-ABJ-03", "Poste Source Cocody", "Abidjan", 1800, "90kV", "33kV", 2980),
                ("TR-ABJ-04", "Poste Source Treichville", "Abidjan", 1500, "33kV", "15kV", 2100),
                ("TR-ABJ-05", "Poste Source Marcory", "Abidjan", 1600, "33kV", "15kV", 2650),
                ("TR-ABJ-06", "Poste Source Adjamé", "Abidjan", 1200, "33kV", "15kV", 1980),
                ("TR-ABJ-07", "Poste Source Plateau", "Abidjan", 2200, "90kV", "33kV", 4800),
                ("TR-ABJ-08", "Poste Source Koumassi", "Abidjan", 1400, "33kV", "15kV", 2300),
                ("TR-ABJ-09", "Poste Source Port-Bouët", "Abidjan", 1700, "90kV", "33kV", 3100),
                ("TR-ABJ-10", "Poste Source Bingerville", "Abidjan", 1100, "33kV", "15kV", 1850),
                
                # Yamoussoukro (3 postes)
                ("TR-YAM-01", "Poste Source Yamoussoukro Centre", "Yamoussoukro", 800, "90kV", "33kV", 1200),
                ("TR-YAM-02", "Poste Source Yamoussoukro Nord", "Yamoussoukro", 600, "33kV", "15kV", 950),
                ("TR-YAM-03", "Poste Source Yamoussoukro Sud", "Yamoussoukro", 700, "33kV", "15kV", 1100),
                
                # Bouaké (3 postes)
                ("TR-BOU-01", "Poste Source Bouaké Nord", "Bouaké", 1000, "90kV", "33kV", 1540),
                ("TR-BOU-02", "Poste Source Bouaké Centre", "Bouaké", 850, "33kV", "15kV", 1320),
                ("TR-BOU-03", "Poste Source Bouaké Sud", "Bouaké", 750, "33kV", "15kV", 1180),
                
                # Daloa (2 postes)
                ("TR-DAL-01", "Poste Source Daloa Centre", "Daloa", 700, "33kV", "15kV", 980),
                ("TR-DAL-02", "Poste Source Daloa Est", "Daloa", 550, "33kV", "15kV", 820),
                
                # Korhogo (3 postes)
                ("TR-KOR-01", "Poste Source Korhogo Nord", "Korhogo", 650, "90kV", "33kV", 890),
                ("TR-KOR-02", "Poste Source Korhogo Centre", "Korhogo", 600, "33kV", "15kV", 780),
                ("TR-KOR-03", "Poste Source Korhogo Sud", "Korhogo", 500, "33kV", "15kV", 720),
                
                # Dimbokro (2 postes)
                ("TR-DIM-01", "Poste Source Dimbokro", "Dimbokro", 450, "33kV", "15kV", 580),
                ("TR-DIM-02", "Poste Source Dimbokro Ouest", "Dimbokro", 400, "33kV", "15kV", 520),
                
                # San-Pédro (2 postes)
                ("TR-SAN-01", "Poste Source San-Pédro", "San-Pédro", 900, "90kV", "33kV", 1680),
                ("TR-SAN-02", "Poste Source San-Pédro Port", "San-Pédro", 750, "33kV", "15kV", 1250),
                
                # Man (2 postes)
                ("TR-MAN-01", "Poste Source Man", "Man", 500, "33kV", "15kV", 720),
                ("TR-MAN-02", "Poste Source Man Ouest", "Man", 450, "33kV", "15kV", 650),
                
                # Gagnoa (1 poste)
                ("TR-GAG-01", "Poste Source Gagnoa", "Gagnoa", 400, "33kV", "15kV", 580),
                
                # Odienné (1 poste)
                ("TR-ODI-01", "Poste Source Odienné", "Odienné", 350, "33kV", "15kV", 480),
                
                # Bondoukou (1 poste)
                ("TR-BON-01", "Poste Source Bondoukou", "Bondoukou", 380, "33kV", "15kV", 520),
            ]
            
            for tr in transformers:
                await conn.execute("""
                    INSERT INTO transformers (id, name, zone, capacity_kva, voltage_hv, voltage_lv, meters_count)
                    VALUES ($1,$2,$3,$4,$5,$6,$7)
                    ON CONFLICT (id) DO NOTHING
                """, *tr)
            
            logger.info(f"✅ {len(transformers)} transformateurs insérés")

            # ==================== ZONES ====================
            zones = [
                # Zones par ville avec charges typiques
                ("Abidjan", 82.0, 28500, 5.2),
                ("Yamoussoukro", 55.0, 3250, 3.8),
                ("Bouaké", 63.0, 4040, 4.1),
                ("Daloa", 48.0, 1800, 2.9),
                ("Korhogo", 42.0, 2390, 2.5),
                ("Dimbokro", 38.0, 1100, 2.2),
                ("San-Pédro", 58.0, 2930, 3.5),
                ("Man", 45.0, 1370, 2.7),
                ("Gagnoa", 41.0, 1100, 2.3),
                ("Odienné", 35.0, 480, 1.8),
                ("Bondoukou", 37.0, 520, 2.0),
            ]
            
            for z in zones:
                await conn.execute("""
                    INSERT INTO zones (name, load_pct, meters_count, loss_pct)
                    VALUES ($1,$2,$3,$4)
                    ON CONFLICT (name) DO NOTHING
                """, *z)
            
            logger.info(f"✅ {len(zones)} zones insérées")

            # ==================== COMPTEURS ====================
            # Association des transformateurs aux zones
            zones_transformers = {
                "Abidjan": [tr[0] for tr in transformers if tr[2] == "Abidjan"],
                "Yamoussoukro": [tr[0] for tr in transformers if tr[2] == "Yamoussoukro"],
                "Bouaké": [tr[0] for tr in transformers if tr[2] == "Bouaké"],
                "Daloa": [tr[0] for tr in transformers if tr[2] == "Daloa"],
                "Korhogo": [tr[0] for tr in transformers if tr[2] == "Korhogo"],
                "Dimbokro": [tr[0] for tr in transformers if tr[2] == "Dimbokro"],
                "San-Pédro": [tr[0] for tr in transformers if tr[2] == "San-Pédro"],
                "Man": [tr[0] for tr in transformers if tr[2] == "Man"],
                "Gagnoa": [tr[0] for tr in transformers if tr[2] == "Gagnoa"],
                "Odienné": [tr[0] for tr in transformers if tr[2] == "Odienné"],
                "Bondoukou": [tr[0] for tr in transformers if tr[2] == "Bondoukou"],
            }
            
            meter_count = 0
            for zone, tr_list in zones_transformers.items():
                # Nombre de compteurs par zone (proportionnel à la population)
                if zone == "Abidjan":
                    nb_meters = 500
                elif zone in ["Yamoussoukro", "Bouaké", "San-Pédro"]:
                    nb_meters = 200
                elif zone in ["Daloa", "Korhogo", "Man"]:
                    nb_meters = 150
                else:
                    nb_meters = 100
                
                # Répartir les compteurs entre les transformateurs de la zone
                for i in range(1, nb_meters + 1):
                    meter_id = f"MTR-{zone[:3].upper()}-{str(i).zfill(4)}"
                    # Choisir un transformateur au hasard dans la zone
                    tr_id = tr_list[i % len(tr_list)] if tr_list else None
                    
                    await conn.execute("""
                        INSERT INTO meters (id, zone, transformer_id)
                        VALUES ($1,$2,$3)
                        ON CONFLICT (id) DO NOTHING
                    """, meter_id, zone, tr_id)
                    meter_count += 1
            
            logger.info(f"✅ {meter_count} compteurs insérés")

    # ─── Insertions ──────────────────────────────────────────────────────────

    async def insert_meter_reading(self, reading: Dict[str, Any]):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO meter_readings
                    (meter_id, recorded_at, voltage, current_amp, power_kw, energy_kwh, power_factor, frequency)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            """,
                reading["meter_id"],
                reading["recorded_at"],
                reading["voltage"],
                reading["current_amp"],
                reading["power_kw"],
                reading["energy_kwh"],
                reading["power_factor"],
                reading["frequency"],
            )

    async def insert_transformer_reading(self, reading: Dict[str, Any]):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO transformer_readings
                    (transformer_id, recorded_at, load_pct, voltage_v,
                     phase_a_amp, phase_b_amp, phase_c_amp, imbalance_pct, status)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            """,
                reading["transformer_id"],
                reading["recorded_at"],
                reading["load_pct"],
                reading["voltage_v"],
                reading["phase_a_amp"],
                reading["phase_b_amp"],
                reading["phase_c_amp"],
                reading["imbalance_pct"],
                reading["status"],
            )

    async def insert_network_stream(self, stream: Dict[str, Any]):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO network_stream
                    (recorded_at, injection_kw, consumption_kw, losses_kw, avg_voltage_v, loss_rate_pct)
                VALUES ($1,$2,$3,$4,$5,$6)
            """,
                stream["recorded_at"],
                stream["injection_kw"],
                stream["consumption_kw"],
                stream["losses_kw"],
                stream["avg_voltage_v"],
                stream["loss_rate_pct"],
            )

    async def insert_alert(self, alert: Dict[str, Any]):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO alerts
                    (id, alert_type, category, message, zone, transformer_id, meter_id, created_at)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
                ON CONFLICT (id) DO NOTHING
            """,
                alert["id"],
                alert["alert_type"],
                alert["category"],
                alert["message"],
                alert.get("zone"),
                alert.get("transformer_id"),
                alert.get("meter_id"),
                alert["created_at"],
            )

    async def insert_kpi_snapshot(self, kpi: Dict[str, Any]):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                INSERT INTO kpi_snapshots
                    (recorded_at, total_meters, active_transformers, critical_alerts,
                     warning_alerts, network_loss_pct, avg_voltage_v, imbalance_rate_pct, overloaded_tr_pct)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            """,
                kpi["recorded_at"],
                kpi["total_meters"],
                kpi["active_transformers"],
                kpi["critical_alerts"],
                kpi["warning_alerts"],
                kpi["network_loss_pct"],
                kpi["avg_voltage_v"],
                kpi["imbalance_rate_pct"],
                kpi["overloaded_tr_pct"],
            )

    async def update_zone(self, zone_name: str, load_pct: float, loss_pct: float):
        async with self.pool.acquire() as conn:
            await conn.execute("""
                UPDATE zones SET load_pct=$2, loss_pct=$3, updated_at=NOW()
                WHERE name=$1
            """, zone_name, load_pct, loss_pct)

    async def close(self):
        if self.pool:
            await self.pool.close()
            logger.info("Pool PostgreSQL fermé")