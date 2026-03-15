"""
Configuration centralisée du HES
"""

import os
from dataclasses import dataclass, field
from typing import List


@dataclass
class HESConfig:
    # ─── PostgreSQL ───────────────────────────────────────────────
    PG_HOST: str = os.getenv("PG_HOST", "localhost")
    PG_PORT: int = int(os.getenv("PG_PORT", "5432"))
    PG_DB: str = os.getenv("PG_DB", "hes_db")
    PG_USER: str = os.getenv("PG_USER", "postgres")
    PG_PASSWORD: str = os.getenv("PG_PASSWORD", "Ndri2902")
    PG_POOL_MIN: int = 2
    PG_POOL_MAX: int = 10

    # ─── Kafka ────────────────────────────────────────────────────
    KAFKA_BROKERS: List[str] = field(default_factory=lambda: [
        os.getenv("KAFKA_BROKERS", "localhost:9092")
    ])
    KAFKA_CLIENT_ID: str = "hes-simulator"

    # Topics Kafka
    TOPIC_METER_READINGS: str = "meter_readings"
    TOPIC_TRANSFORMER_LOAD: str = "transformer_load"
    TOPIC_ALERTS: str = "alerts"
    TOPIC_NETWORK_STREAM: str = "network_stream"
    TOPIC_EVENTS: str = "events"

    # ─── Intervalles de génération (secondes) - BEAUCOUP PLUS LONGS ───────────
    METER_INTERVAL_SEC: float = 60.0        # ← 1 minute au lieu de 5s
    TRANSFORMER_INTERVAL_SEC: float = 30.0   # ← 30 secondes au lieu de 2s
    NETWORK_STREAM_INTERVAL_SEC: float = 30.0 # ← 30 secondes
    ALERT_CHECK_INTERVAL_SEC: float = 120.0   # ← 2 minutes
    KPI_INTERVAL_SEC: float = 300.0           # ← 5 minutes

    # ─── Seuils réseau ───────────────────────────────────────────
    VOLTAGE_MIN: float = 207.0   # Tension min (V)
    VOLTAGE_MAX: float = 253.0   # Tension max (V)
    OVERLOAD_THRESHOLD: float = 90.0   # Surcharge TR (%)
    WARNING_THRESHOLD: float = 75.0    # Attention TR (%)
    IMBALANCE_THRESHOLD: float = 20.0  # Déséquilibre phases (%)
    LOSS_THRESHOLD_HIGH: float = 5.0   # Pertes BT critique (%)
    LOSS_THRESHOLD_WARNING: float = 3.0  # Pertes BT attention (%)

    @property
    def pg_dsn(self) -> str:
        return (
            f"postgresql://{self.PG_USER}:{self.PG_PASSWORD}"
            f"@{self.PG_HOST}:{self.PG_PORT}/{self.PG_DB}"
        )