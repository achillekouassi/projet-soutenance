"""
Scheduler HES — orchestre toutes les tâches de génération en parallèle
"""

import asyncio
import logging
from typing import List

from config import HESConfig
from database import DatabaseManager
from kafka_publisher import KafkaPublisher
from data_generator import HESDataGenerator

logger = logging.getLogger("HES.Scheduler")


class HESScheduler:
    def __init__(
        self,
        config: HESConfig,
        db: DatabaseManager,
        kafka: KafkaPublisher,
        generator: HESDataGenerator,
    ):
        self.config = config
        self.db = db
        self.kafka = kafka
        self.gen = generator
        self._running = True

    # ─── Tâche 1 : Lectures compteurs ────────────────────────────────────────

    async def _task_meter_readings(self):
        """Publie des lectures de compteurs en batch toutes les N secondes."""
        logger.info(f"[Task] Lectures compteurs démarré (interval={self.config.METER_INTERVAL_SEC}s)")
        while self._running:
            try:
                readings = self.gen.generate_batch_meter_readings(count=20)
                for reading in readings:
                    # Stockage PostgreSQL
                    await self.db.insert_meter_reading(reading)
                    # Publication Kafka
                    await self.kafka.publish_meter_reading(reading)
                logger.debug(f"✅ {len(readings)} lectures compteurs publiées")
            except Exception as e:
                logger.error(f"Erreur task_meter_readings: {e}")
            await asyncio.sleep(self.config.METER_INTERVAL_SEC)

    # ─── Tâche 2 : Mesures transformateurs ───────────────────────────────────

    async def _task_transformer_readings(self):
        """Génère les mesures de tous les transformateurs et détecte les alertes."""
        logger.info(f"[Task] Mesures transformateurs démarré (interval={self.config.TRANSFORMER_INTERVAL_SEC}s)")
        while self._running:
            try:
                tr_readings = self.gen.generate_all_transformer_readings()
                network = self.gen.generate_network_stream()
                alerts  = self.gen.generate_alerts_from_readings(tr_readings, network)

                # Stockage + publication transformateurs
                for tr in tr_readings:
                    await self.db.insert_transformer_reading(tr)
                    await self.kafka.publish_transformer_reading(tr)

                # Alertes
                for alert in alerts:
                    await self.db.insert_alert(alert)
                    await self.kafka.publish_alert(alert)

                if alerts:
                    logger.warning(f"⚠️  {len(alerts)} alerte(s) générée(s)")

            except Exception as e:
                logger.error(f"Erreur task_transformer_readings: {e}")
            await asyncio.sleep(self.config.TRANSFORMER_INTERVAL_SEC)

    # ─── Tâche 3 : Flux réseau temps réel ────────────────────────────────────

    async def _task_network_stream(self):
        """Publie le flux réseau global à haute fréquence."""
        logger.info(f"[Task] Flux réseau démarré (interval={self.config.NETWORK_STREAM_INTERVAL_SEC}s)")
        while self._running:
            try:
                stream = self.gen.generate_network_stream()
                await self.db.insert_network_stream(stream)
                await self.kafka.publish_network_stream(stream)
                logger.debug(
                    f"📡 Flux: inj={stream['injection_kw']}kW "
                    f"conso={stream['consumption_kw']}kW "
                    f"pertes={stream['loss_rate_pct']}%"
                )
            except Exception as e:
                logger.error(f"Erreur task_network_stream: {e}")
            await asyncio.sleep(self.config.NETWORK_STREAM_INTERVAL_SEC)

    # ─── Tâche 4 : KPI snapshot ──────────────────────────────────────────────

    async def _task_kpi_snapshot(self):
        """Prend un snapshot KPI global périodiquement."""
        logger.info(f"[Task] KPI snapshot démarré (interval={self.config.KPI_INTERVAL_SEC}s)")
        while self._running:
            try:
                tr_readings = self.gen.generate_all_transformer_readings()
                network     = self.gen.generate_network_stream()
                alerts      = self.gen.generate_alerts_from_readings(tr_readings, network)
                kpi         = self.gen.generate_kpi_snapshot(tr_readings, alerts, network)

                await self.db.insert_kpi_snapshot(kpi)
                await self.kafka.publish_kpi(kpi)
                logger.info(
                    f"📊 KPI: pertes={kpi['network_loss_pct']}% "
                    f"tensions={kpi['avg_voltage_v']}V "
                    f"alertes_critiques={kpi['critical_alerts']}"
                )
            except Exception as e:
                logger.error(f"Erreur task_kpi_snapshot: {e}")
            await asyncio.sleep(self.config.KPI_INTERVAL_SEC)

    # ─── Orchestration ───────────────────────────────────────────────────────

    async def run(self):
        """Lance toutes les tâches en parallèle."""
        tasks = [
            asyncio.create_task(self._task_meter_readings(),      name="meter_readings"),
            asyncio.create_task(self._task_transformer_readings(), name="transformer_readings"),
            asyncio.create_task(self._task_network_stream(),       name="network_stream"),
            asyncio.create_task(self._task_kpi_snapshot(),         name="kpi_snapshot"),
        ]
        logger.info(f"🔄 {len(tasks)} tâches HES en cours d'exécution")

        try:
            await asyncio.gather(*tasks)
        except asyncio.CancelledError:
            logger.info("Tâches annulées — arrêt propre")
        finally:
            for task in tasks:
                task.cancel()
            await self.kafka.close()
            await self.db.close()
