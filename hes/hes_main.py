"""
HES (Head-End System) - Simulateur de données en temps réel
Génère des données pour : compteurs, transformateurs, alertes, flux réseau
Stockage : PostgreSQL | Publication : Kafka
"""

import asyncio
import logging
import signal
import sys

from config import HESConfig
from database import DatabaseManager
from kafka_publisher import KafkaPublisher
from data_generator import HESDataGenerator
from scheduler import HESScheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("HES")


async def main():
    logger.info("🚀 Démarrage du HES (Head-End System)")

    config = HESConfig()

    # Init DB
    db = DatabaseManager(config)
    await db.connect()
    await db.create_tables()
    logger.info("✅ PostgreSQL connecté et tables créées")

    # Init Kafka
    kafka = KafkaPublisher(config)
    await kafka.connect()
    logger.info("✅ Kafka connecté")

    # Init générateur de données
    generator = HESDataGenerator()

    # Init scheduler
    scheduler = HESScheduler(config, db, kafka, generator)

    # Gestion propre de l'arrêt
    loop = asyncio.get_event_loop()

    def shutdown(sig, frame):
        logger.info(f"⛔ Signal {sig} reçu - arrêt propre...")
        loop.stop()

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    logger.info("⚡ HES en cours d'exécution - Ctrl+C pour arrêter")
    await scheduler.run()


if __name__ == "__main__":
    asyncio.run(main())
