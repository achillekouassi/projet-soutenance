"""
Kafka Publisher — publie les messages sur les topics du HES
"""

import json
import logging
from datetime import datetime, date
from decimal import Decimal
from typing import Any, Dict

from aiokafka import AIOKafkaProducer
from config import HESConfig

logger = logging.getLogger("HES.Kafka")


class HESEncoder(json.JSONEncoder):
    """Sérialise les types Python non-JSON-natifs."""
    def default(self, obj):
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def _serialize(data: Any) -> bytes:
    return json.dumps(data, cls=HESEncoder).encode("utf-8")


class KafkaPublisher:
    def __init__(self, config: HESConfig):
        self.config = config
        self.producer: AIOKafkaProducer = None

    async def connect(self):
        self.producer = AIOKafkaProducer(
            bootstrap_servers=self.config.KAFKA_BROKERS,
            client_id=self.config.KAFKA_CLIENT_ID,
            value_serializer=_serialize,
            compression_type="gzip",
            acks="all",           # Durabilité maximale
            max_batch_size=32768,
            linger_ms=50,         # Micro-batch pour throughput
        )
        await self.producer.start()
        logger.info(f"Kafka producer connecté → {self.config.KAFKA_BROKERS}")

    async def publish(self, topic: str, message: Dict[str, Any], key: str = None):
        """Publie un message sur un topic Kafka."""
        try:
            key_bytes = key.encode("utf-8") if key else None
            await self.producer.send_and_wait(topic, value=message, key=key_bytes)
        except Exception as e:
            logger.error(f"Erreur publication Kafka [{topic}]: {e}")

    # ─── Méthodes spécialisées par topic ──────────────────────────────────────

    async def publish_meter_reading(self, reading: Dict[str, Any]):
        await self.publish(
            self.config.TOPIC_METER_READINGS,
            reading,
            key=reading.get("meter_id"),
        )

    async def publish_transformer_reading(self, reading: Dict[str, Any]):
        await self.publish(
            self.config.TOPIC_TRANSFORMER_LOAD,
            reading,
            key=reading.get("transformer_id"),
        )

    async def publish_network_stream(self, stream: Dict[str, Any]):
        await self.publish(
            self.config.TOPIC_NETWORK_STREAM,
            stream,
        )

    async def publish_alert(self, alert: Dict[str, Any]):
        await self.publish(
            self.config.TOPIC_ALERTS,
            alert,
            key=alert.get("id"),
        )

    async def publish_kpi(self, kpi: Dict[str, Any]):
        await self.publish(
            self.config.TOPIC_EVENTS,
            {"type": "kpi_snapshot", "payload": kpi},
        )

    async def close(self):
        if self.producer:
            await self.producer.stop()
            logger.info("Kafka producer arrêté")
