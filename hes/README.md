# HES Simulator — Réseau BT Côte d'Ivoire

Simulateur Python asynchrone d'un **Head-End System (HES)** qui :
- Génère des données temps réel de compteurs AMI et transformateurs BT
- Stocke les mesures dans **PostgreSQL**
- Publie les messages sur **Apache Kafka** pour consommation par Spring Boot

---

## Architecture

```
HES Simulator (Python)
    ├─ data_generator.py   → Génération de données réalistes
    ├─ database.py         → Stockage PostgreSQL (asyncpg)
    ├─ kafka_publisher.py  → Publication Kafka (aiokafka)
    ├─ scheduler.py        → Orchestration des tâches async
    └─ hes_main.py         → Point d'entrée
```

## Topics Kafka publiés

| Topic              | Contenu                         | Intervalle |
|--------------------|---------------------------------|------------|
| `meter_readings`   | Lectures compteurs AMI (V, A, kW) | 5s (batch 20) |
| `transformer_load` | Charge + phases + statut TR     | 2s         |
| `network_stream`   | Flux global injection/conso/pertes | 1.5s     |
| `alerts`           | Alertes surcharge/tension/déséquilibre | On event |
| `events`           | Snapshots KPI agrégés           | 10s        |

## Tables PostgreSQL

| Table                  | Description                        |
|------------------------|------------------------------------|
| `meters`               | Référentiel compteurs AMI          |
| `meter_readings`       | Time-series lectures compteurs     |
| `transformers`         | Référentiel transformateurs        |
| `transformer_readings` | Time-series mesures transformateurs|
| `network_stream`       | Flux réseau global                 |
| `alerts`               | Alertes détectées                  |
| `kpi_snapshots`        | KPI agrégés périodiques            |
| `zones`                | État agrégé par zone               |

---

## Démarrage rapide

### Option 1 — Docker Compose (recommandé)
```bash
docker-compose up -d
```

### Option 2 — Environnement local
```bash
# 1. Installer les dépendances
pip install -r requirements.txt

# 2. Variables d'environnement (optionnel, defaults fournis)
export PG_HOST=localhost
export PG_DB=hes_db
export PG_USER=postgres
export PG_PASSWORD=postgres
export KAFKA_BROKERS=localhost:9092

# 3. Lancer
python hes_main.py
```

---

## Consommation Spring Boot

Votre application Spring Boot doit consommer les topics Kafka :

```java
// application.yml
spring:
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      group-id: springboot-hes
      auto-offset-reset: latest
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
```

```java
@KafkaListener(topics = "transformer_load", groupId = "springboot-hes")
public void onTransformerReading(TransformerReadingDTO reading) {
    // Traitement + envoi WebSocket au frontend
}
```

---

## Format des messages Kafka

### `meter_readings`
```json
{
  "meter_id": "MTR-0042",
  "recorded_at": "2025-03-07T14:32:01.123Z",
  "voltage": 219.84,
  "current_amp": 28.41,
  "power_kw": 5.931,
  "energy_kwh": 243.5,
  "power_factor": 0.951,
  "frequency": 50.02
}
```

### `transformer_load`
```json
{
  "transformer_id": "TR-003",
  "recorded_at": "2025-03-07T14:32:01.456Z",
  "load_pct": 93.4,
  "voltage_v": 217.8,
  "phase_a_amp": 82.1,
  "phase_b_amp": 79.3,
  "phase_c_amp": 84.7,
  "imbalance_pct": 6.7,
  "status": "critical",
  "zone": "Zone Est"
}
```

### `alerts`
```json
{
  "id": "ALT-000042",
  "alert_type": "critical",
  "category": "overload",
  "message": "Surcharge critique TR-003 (93.4%)",
  "zone": "Zone Est",
  "transformer_id": "TR-003",
  "created_at": "2025-03-07T14:32:01.789Z"
}
```
