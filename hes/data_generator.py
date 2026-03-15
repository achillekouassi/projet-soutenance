"""
Générateur de données temps réel simulées pour le réseau BT
Version PRÉSENTATION DG - Alertes progressives jusqu'à 99%
"""

import math
import random
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


# ─── État persistant des transformateurs ─────────────────────────────────────
# 30 transformateurs répartis dans toute la Côte d'Ivoire
# Dans data_generator.py - Modifiez TRANSFORMER_BASE

TRANSFORMER_BASE = {
    # Abidjan (10 postes) - METTRE TOUTES LES CHARGES À 50%
    "TR-ABJ-01": {"name": "Poste Source Abobo", "zone": "Abidjan", "capacity": 2000, "base_load": 50.0, "base_voltage": 220.0, "meters": 3420},
    "TR-ABJ-02": {"name": "Poste Source Yopougon", "zone": "Abidjan", "capacity": 2500, "base_load": 50.0, "base_voltage": 221.0, "meters": 5200},
    "TR-ABJ-03": {"name": "Poste Source Cocody", "zone": "Abidjan", "capacity": 1800, "base_load": 50.0, "base_voltage": 220.0, "meters": 2980},
    "TR-ABJ-04": {"name": "Poste Source Treichville", "zone": "Abidjan", "capacity": 1500, "base_load": 50.0, "base_voltage": 222.0, "meters": 2100},
    "TR-ABJ-05": {"name": "Poste Source Marcory", "zone": "Abidjan", "capacity": 1600, "base_load": 50.0, "base_voltage": 220.0, "meters": 2650},
    "TR-ABJ-06": {"name": "Poste Source Adjamé", "zone": "Abidjan", "capacity": 1200, "base_load": 50.0, "base_voltage": 218.0, "meters": 1980},
    "TR-ABJ-07": {"name": "Poste Source Plateau", "zone": "Abidjan", "capacity": 2200, "base_load": 50.0, "base_voltage": 221.0, "meters": 4800},
    "TR-ABJ-08": {"name": "Poste Source Koumassi", "zone": "Abidjan", "capacity": 1400, "base_load": 50.0, "base_voltage": 220.0, "meters": 2300},
    "TR-ABJ-09": {"name": "Poste Source Port-Bouët", "zone": "Abidjan", "capacity": 1700, "base_load": 50.0, "base_voltage": 219.0, "meters": 3100},
    "TR-ABJ-10": {"name": "Poste Source Bingerville", "zone": "Abidjan", "capacity": 1100, "base_load": 50.0, "base_voltage": 221.0, "meters": 1850},
    
    # Yamoussoukro (3 postes)
    "TR-YAM-01": {"name": "Poste Source Yamoussoukro Centre", "zone": "Yamoussoukro", "capacity": 800, "base_load": 50.0, "base_voltage": 220.0, "meters": 1200},
    "TR-YAM-02": {"name": "Poste Source Yamoussoukro Nord", "zone": "Yamoussoukro", "capacity": 600, "base_load": 50.0, "base_voltage": 221.0, "meters": 950},
    "TR-YAM-03": {"name": "Poste Source Yamoussoukro Sud", "zone": "Yamoussoukro", "capacity": 700, "base_load": 50.0, "base_voltage": 219.0, "meters": 1100},
    
    # Bouaké (3 postes)
    "TR-BOU-01": {"name": "Poste Source Bouaké Nord", "zone": "Bouaké", "capacity": 1000, "base_load": 50.0, "base_voltage": 220.0, "meters": 1540},
    "TR-BOU-02": {"name": "Poste Source Bouaké Centre", "zone": "Bouaké", "capacity": 850, "base_load": 50.0, "base_voltage": 221.0, "meters": 1320},
    "TR-BOU-03": {"name": "Poste Source Bouaké Sud", "zone": "Bouaké", "capacity": 750, "base_load": 50.0, "base_voltage": 219.0, "meters": 1180},
    
    # Daloa (2 postes)
    "TR-DAL-01": {"name": "Poste Source Daloa Centre", "zone": "Daloa", "capacity": 700, "base_load": 50.0, "base_voltage": 220.0, "meters": 980},
    "TR-DAL-02": {"name": "Poste Source Daloa Est", "zone": "Daloa", "capacity": 550, "base_load": 50.0, "base_voltage": 221.0, "meters": 820},
    
    # Korhogo (3 postes) - METTRE AUSSI À 50%
    "TR-KOR-01": {"name": "Poste Source Korhogo Nord", "zone": "Korhogo", "capacity": 650, "base_load": 50.0, "base_voltage": 220.0, "meters": 890},
    "TR-KOR-02": {"name": "Poste Source Korhogo Centre", "zone": "Korhogo", "capacity": 600, "base_load": 50.0, "base_voltage": 221.0, "meters": 780},
    "TR-KOR-03": {"name": "Poste Source Korhogo Sud", "zone": "Korhogo", "capacity": 500, "base_load": 50.0, "base_voltage": 219.0, "meters": 720},
    
    # Dimbokro (2 postes)
    "TR-DIM-01": {"name": "Poste Source Dimbokro", "zone": "Dimbokro", "capacity": 450, "base_load": 50.0, "base_voltage": 220.0, "meters": 580},
    "TR-DIM-02": {"name": "Poste Source Dimbokro Ouest", "zone": "Dimbokro", "capacity": 400, "base_load": 50.0, "base_voltage": 221.0, "meters": 520},
    
    # San-Pédro (2 postes)
    "TR-SAN-01": {"name": "Poste Source San-Pédro", "zone": "San-Pédro", "capacity": 900, "base_load": 50.0, "base_voltage": 220.0, "meters": 1680},
    "TR-SAN-02": {"name": "Poste Source San-Pédro Port", "zone": "San-Pédro", "capacity": 750, "base_load": 50.0, "base_voltage": 221.0, "meters": 1250},
    
    # Man (2 postes)
    "TR-MAN-01": {"name": "Poste Source Man", "zone": "Man", "capacity": 500, "base_load": 50.0, "base_voltage": 220.0, "meters": 720},
    "TR-MAN-02": {"name": "Poste Source Man Ouest", "zone": "Man", "capacity": 450, "base_load": 50.0, "base_voltage": 221.0, "meters": 650},
    
    # Gagnoa (1 poste)
    "TR-GAG-01": {"name": "Poste Source Gagnoa", "zone": "Gagnoa", "capacity": 400, "base_load": 50.0, "base_voltage": 220.0, "meters": 580},
    
    # Odienné (1 poste)
    "TR-ODI-01": {"name": "Poste Source Odienné", "zone": "Odienné", "capacity": 350, "base_load": 50.0, "base_voltage": 221.0, "meters": 480},
    
    # Bondoukou (1 poste)
    "TR-BON-01": {"name": "Poste Source Bondoukou", "zone": "Bondoukou", "capacity": 380, "base_load": 50.0, "base_voltage": 220.0, "meters": 520},
}

ZONE_BASE = {
    "Abidjan": {"base_load": 82.0, "meters": 28500, "base_loss": 5.2},
    "Yamoussoukro": {"base_load": 55.0, "meters": 3250, "base_loss": 3.8},
    "Bouaké": {"base_load": 63.0, "meters": 4040, "base_loss": 4.1},
    "Daloa": {"base_load": 48.0, "meters": 1800, "base_loss": 2.9},
    "Korhogo": {"base_load": 42.0, "meters": 2390, "base_loss": 2.5},
    "Dimbokro": {"base_load": 38.0, "meters": 1100, "base_loss": 2.2},
    "San-Pédro": {"base_load": 58.0, "meters": 2930, "base_loss": 3.5},
    "Man": {"base_load": 45.0, "meters": 1370, "base_loss": 2.7},
    "Gagnoa": {"base_load": 41.0, "meters": 1100, "base_loss": 2.3},
    "Odienné": {"base_load": 35.0, "meters": 480, "base_loss": 1.8},
    "Bondoukou": {"base_load": 37.0, "meters": 520, "base_loss": 2.0},
}

# Génération des IDs de compteurs
METER_IDS = [f"MTR-{zone[:3].upper()}-{str(i).zfill(4)}" 
             for zone in ZONE_BASE.keys() 
             for i in range(1, 51)]  # 50 compteurs par zone


class HESDataGenerator:
    """Génère des données réalistes avec dérive temporelle et bruit."""

    def __init__(self):
        self._alert_counter = 0
        self._prev_network: Optional[Dict] = None
        
        # Transformateurs critiques pour la démo (seulement 2)
        self._critical_transformers = [
            "TR-ABJ-03",  # Cocody, Abidjan
            "TR-KOR-01",  # Korhogo Nord
        ]
        
        # Planification des alertes
        self._alert_schedule = {}
        self._app_start_time = None
        
        # Configuration des délais (en secondes)
        self.WARNING_INTERVAL = 120     # 2 minutes entre chaque warning
        self.WARNING_COUNT = 3           # 3 warnings avant premier critique
        self.CRITICAL_INTERVAL = 180     # 3 minutes entre chaque critique
        self.CRITICAL_COUNT = 4           # 4 critiques (96% → 99%)
        self.SPACING_BETWEEN_TR = 120    # 2 minutes entre les deux transformateurs
        
        # État pour chaque TR
        self._tr_state = {
            tr_id: {
                "load": data["base_load"], 
                "voltage": data["base_voltage"],
                "status": "normal"
            }
            for tr_id, data in TRANSFORMER_BASE.items()
        }

    def _now(self) -> datetime:
        return datetime.now(timezone.utc)

    def _jitter(self, base: float, noise_pct: float = 0.02) -> float:
        """Ajoute du bruit gaussien (2% de variation)"""
        sigma = base * noise_pct
        return max(0.0, random.gauss(base, sigma))

    def _time_factor(self) -> float:
        """Facteur sinusoïdal pour variations quotidiennes (réaliste)"""
        hour = datetime.now().hour + datetime.now().minute / 60.0
        # Pic à 8h et 19h
        morning = math.exp(-((hour - 8) ** 2) / 15)
        evening = math.exp(-((hour - 19) ** 2) / 15)
        return 0.8 + 0.2 * max(morning, evening)

    # ─── INITIALISATION DES ALERTES PLANIFIÉES ───────────────────────────────

    def initialize_alerts(self):
        """Initialise la séquence d'alertes pour les 2 transformateurs"""
        self._app_start_time = time.time()
        
        print("\n" + "="*80)
        print("📋 PLANIFICATION DES ALERTES POUR LA PRÉSENTATION DG")
        print("="*80)
        
        # === TR-ABJ-03 (Cocody, Abidjan) ===
        tr1 = "TR-ABJ-03"
        tr1_info = TRANSFORMER_BASE.get(tr1, {})
        tr1_schedule = []
        
        # 3 warnings espacés de 2 minutes
        for i in range(self.WARNING_COUNT):
            warning_time = self._app_start_time + (i + 1) * self.WARNING_INTERVAL
            tr1_schedule.append({
                "type": "warning",
                "time": warning_time,
                "sent": False,
                "number": i + 1,
                "load": 85.0 + (i * 3)  # 85%, 88%, 91%
            })
        
        # 4 critiques espacés de 3 minutes
        base_critical_time = self._app_start_time + (self.WARNING_COUNT * self.WARNING_INTERVAL) + self.CRITICAL_INTERVAL
        for i in range(self.CRITICAL_COUNT):
            critical_time = base_critical_time + (i * self.CRITICAL_INTERVAL)
            tr1_schedule.append({
                "type": "critical",
                "time": critical_time,
                "sent": False,
                "number": i + 1,
                "load": 96.0 + i  # 96%, 97%, 98%, 99%
            })
        
        self._alert_schedule[tr1] = {
            "zone": tr1_info.get("zone", "Abidjan"),
            "name": tr1_info.get("name", tr1),
            "alerts": tr1_schedule,
            "current_load": 82.0
        }
        
        # Afficher planning TR1
        print(f"\n📌 {tr1} - {tr1_info.get('name')} ({tr1_info.get('zone')})")
        print("   " + "-"*50)
        for alert in tr1_schedule:
            minutes = int((alert["time"] - self._app_start_time) / 60)
            seconds = int((alert["time"] - self._app_start_time) % 60)
            if alert["type"] == "warning":
                print(f"   ⚠️  WARNING #{alert['number']}/3 à T+{minutes:02d}:{seconds:02d} (Charge: {alert['load']}%)")
            else:
                print(f"   🔥 CRITIQUE #{alert['number']}/4 à T+{minutes:02d}:{seconds:02d} (Charge: {alert['load']}%)")
        
        # === TR-KOR-01 (Korhogo) avec décalage ===
        tr2 = "TR-KOR-01"
        tr2_info = TRANSFORMER_BASE.get(tr2, {})
        tr2_schedule = []
        
        # Décalage après la fin du premier transformateur
        last_alert_time = tr1_schedule[-1]["time"]
        base_offset = last_alert_time - self._app_start_time + self.SPACING_BETWEEN_TR
        
        # 3 warnings pour TR2
        for i in range(self.WARNING_COUNT):
            warning_time = self._app_start_time + base_offset + (i + 1) * self.WARNING_INTERVAL
            tr2_schedule.append({
                "type": "warning",
                "time": warning_time,
                "sent": False,
                "number": i + 1,
                "load": 75.0 + (i * 3)  # 75%, 78%, 81%
            })
        
        # 4 critiques pour TR2
        base_critical_time = warning_time + self.CRITICAL_INTERVAL
        for i in range(self.CRITICAL_COUNT):
            critical_time = base_critical_time + (i * self.CRITICAL_INTERVAL)
            tr2_schedule.append({
                "type": "critical",
                "time": critical_time,
                "sent": False,
                "number": i + 1,
                "load": 96.0 + i  # 96%, 97%, 98%, 99%
            })
        
        self._alert_schedule[tr2] = {
            "zone": tr2_info.get("zone", "Korhogo"),
            "name": tr2_info.get("name", tr2),
            "alerts": tr2_schedule,
            "current_load": 72.0
        }
        
        # Afficher planning TR2
        print(f"\n📌 {tr2} - {tr2_info.get('name')} ({tr2_info.get('zone')})")
        print("   " + "-"*50)
        for alert in tr2_schedule:
            minutes = int((alert["time"] - self._app_start_time) / 60)
            seconds = int((alert["time"] - self._app_start_time) % 60)
            if alert["type"] == "warning":
                print(f"   ⚠️  WARNING #{alert['number']}/3 à T+{minutes:02d}:{seconds:02d} (Charge: {alert['load']}%)")
            else:
                print(f"   🔥 CRITIQUE #{alert['number']}/4 à T+{minutes:02d}:{seconds:02d} (Charge: {alert['load']}%)")
        
        print("\n" + "="*80)
        print("🚀 Démarrage du simulateur - Première alerte dans 2 minutes...")
        print("="*80 + "\n")

    # ─── ENREGISTREMENT DES TRANSFORMATEURS ──────────────────────────────────

    def generate_transformer_registration_message(self) -> Dict[str, Any]:
        """
        Génère un message d'enregistrement pour tous les transformateurs.
        Ce message sera envoyé au démarrage pour initialiser la base Spring Boot.
        """
        transformers = []
        for tr_id, data in TRANSFORMER_BASE.items():
            transformers.append({
                "id": tr_id,
                "name": data["name"],
                "zone": data["zone"],
                "capacity_kva": data["capacity"],
                "voltage_hv": "90kV" if data["capacity"] > 1000 else "33kV",
                "voltage_lv": "33kV" if data["capacity"] > 1000 else "15kV",
                "meters_count": data["meters"],
                "event_type": "transformer_registration"
            })
        
        return {
            "type": "transformer_registration",
            "timestamp": self._now().isoformat(),
            "count": len(transformers),
            "data": transformers
        }

    # ─── LECTURES COMPTEURS ──────────────────────────────────────────────────

    def generate_meter_reading(self, meter_id: Optional[str] = None) -> Dict[str, Any]:
        """Génère une lecture d'un compteur AMI."""
        if meter_id is None:
            meter_id = random.choice(METER_IDS)

        tf = self._time_factor()
        voltage   = self._jitter(220.0, 0.03)          # 220V ± 3%
        current   = self._jitter(30.0 * tf, 0.10)      # Variation modérée
        power_kw  = (voltage * current * 0.95) / 1000
        energy    = self._jitter(250.0 * tf, 0.08)
        pf        = round(random.uniform(0.88, 0.98), 3)
        freq      = round(random.gauss(50.0, 0.05), 2)

        return {
            "id":          str(uuid.uuid4()),
            "meter_id":    meter_id,
            "recorded_at": self._now(),
            "voltage":     round(voltage, 2),
            "current_amp": round(current, 2),
            "power_kw":    round(power_kw, 3),
            "energy_kwh":  round(energy, 3),
            "power_factor": pf,
            "frequency":   freq,
        }

    def generate_batch_meter_readings(self, count: int = 5) -> List[Dict[str, Any]]:
        """Génère un lot de lectures compteurs"""
        sample = random.sample(METER_IDS, min(count, len(METER_IDS)))
        return [self.generate_meter_reading(mid) for mid in sample]

    # ─── MESURES TRANSFORMATEURS ─────────────────────────────────────────────

    def _generate_base_reading(self, tr_id: str) -> Dict[str, Any]:
        """Génère une lecture de base pour un transformateur"""
        base = TRANSFORMER_BASE[tr_id]
        tf = self._time_factor()
        
        # Variation normale
        load = base["base_load"] * (0.95 + 0.1 * tf) + random.uniform(-2, 2)
        load = max(30.0, min(95.0, load))
        
        voltage = base["base_voltage"] - (load - base["base_load"]) * 0.03
        voltage = max(215.0, min(230.0, voltage))
        
        # Courant phases
        base_current = (base["capacity"] * load / 100) / (3 * voltage)
        phase_a = self._jitter(base_current, 0.05)
        phase_b = self._jitter(base_current, 0.05)
        phase_c = self._jitter(base_current, 0.05)
        
        phases = [phase_a, phase_b, phase_c]
        avg_phase = sum(phases) / 3
        imbalance = ((max(phases) - min(phases)) / avg_phase * 100) if avg_phase > 0 else 0.0
        
        return {
            "transformer_id":  tr_id,
            "recorded_at":     self._now(),
            "load_pct":        round(load, 2),
            "voltage_v":       round(voltage, 2),
            "phase_a_amp":     round(phase_a, 2),
            "phase_b_amp":     round(phase_b, 2),
            "phase_c_amp":     round(phase_c, 2),
            "imbalance_pct":   round(imbalance, 2),
            "status":          "normal" if load < 75 else "warning" if load < 90 else "critical",
            "name":            base["name"],
            "zone":            base["zone"],
            "capacity_kva":    base["capacity"],
            "meters_count":    base["meters"],
        }

    def generate_transformer_reading(self, tr_id: str) -> Dict[str, Any]:
        """Génère une mesure pour un transformateur en respectant le planning des alertes"""
        
        # Si c'est un transformateur critique, appliquer le planning
        if tr_id in self._alert_schedule and self._app_start_time is not None:
            schedule = self._alert_schedule[tr_id]
            now = time.time()
            
            # Chercher la dernière alerte envoyée
            last_sent = None
            for alert in reversed(schedule["alerts"]):
                if alert["sent"]:
                    last_sent = alert
                    break
            
            if last_sent:
                # Appliquer la charge de la dernière alerte
                load = last_sent["load"]
                status = last_sent["type"]
                
                # Calculer les autres paramètres en fonction du niveau
                if status == "critical":
                    crit_num = last_sent["number"]
                    voltage = max(200.0, 220.0 - (crit_num * 5))
                    imbalance = min(35.0, 25.0 + (crit_num * 2.5))
                elif status == "warning":
                    warn_num = last_sent["number"]
                    voltage = max(210.0, 220.0 - (warn_num * 3))
                    imbalance = 15.0 + (warn_num * 2)
                else:
                    voltage = 220.0
                    imbalance = 5.0
                
                # Courant phases avec déséquilibre
                base = TRANSFORMER_BASE[tr_id]
                base_current = (base["capacity"] * load / 100) / (3 * voltage)
                phase_a = base_current * (1 + imbalance/200)
                phase_b = base_current * (1 - imbalance/200)
                phase_c = base_current * 1.0
                
                return {
                    "transformer_id":  tr_id,
                    "recorded_at":     self._now(),
                    "load_pct":        round(load, 2),
                    "voltage_v":       round(voltage, 2),
                    "phase_a_amp":     round(phase_a, 2),
                    "phase_b_amp":     round(phase_b, 2),
                    "phase_c_amp":     round(phase_c, 2),
                    "imbalance_pct":   round(imbalance, 2),
                    "status":          status,
                    "name":            base["name"],
                    "zone":            base["zone"],
                    "capacity_kva":    base["capacity"],
                    "meters_count":    base["meters"],
                }
        
        # Pour les autres transformateurs, génération normale
        return self._generate_base_reading(tr_id)

    def generate_all_transformer_readings(self) -> List[Dict[str, Any]]:
        """Génère les lectures pour tous les transformateurs"""
        return [self.generate_transformer_reading(tr_id) for tr_id in TRANSFORMER_BASE]

    # ─── FLUX RÉSEAU GLOBAL ──────────────────────────────────────────────────

    def generate_network_stream(self) -> Dict[str, Any]:
        """Génère un snapshot du flux réseau global avec variations temps réel."""
        tf = self._time_factor()

        if self._prev_network:
            inj  = self._jitter(self._prev_network["injection_kw"],  0.02)
            cons = self._jitter(self._prev_network["consumption_kw"], 0.02)
        else:
            inj  = 850.0 * tf + random.uniform(-20, 20)
            cons = 780.0 * tf + random.uniform(-15, 15)

        losses = abs(inj - cons) + random.uniform(10, 30)
        loss_rate = (losses / inj * 100) if inj > 0 else 0.0
        avg_voltage = self._jitter(219.5, 0.01)

        stream = {
            "recorded_at":    self._now(),
            "injection_kw":   round(inj, 2),
            "consumption_kw": round(cons, 2),
            "losses_kw":      round(losses, 2),
            "avg_voltage_v":  round(avg_voltage, 2),
            "loss_rate_pct":  round(loss_rate, 2),
        }
        self._prev_network = stream
        return stream

    # ─── GÉNÉRATION DES ALERTES PLANIFIÉES ───────────────────────────────────

    def generate_alerts_from_readings(
        self,
        tr_readings: List[Dict[str, Any]],
        network: Dict[str, Any],
    ) -> List[Dict[str, Any]]:
        """Génère les alertes selon le planning défini"""
        alerts = []
        
        if self._app_start_time is None:
            self.initialize_alerts()
            return alerts
        
        now = time.time()
        temps_ecoule = int(now - self._app_start_time)
        minutes = temps_ecoule // 60
        secondes = temps_ecoule % 60
        
        # Vérifier chaque transformateur planifié
        for tr_id, schedule in self._alert_schedule.items():
            
            # Vérifier chaque alerte planifiée
            for alert in schedule["alerts"]:
                if not alert["sent"] and now >= alert["time"]:
                    
                    # Récupérer la charge planifiée
                    load = alert["load"]
                    
                    # Construire le message
                    if alert["type"] == "warning":
                        message = (f"⚠️ ALERTE WARNING #{alert['number']}/3 - Surcharge sur {schedule['name']} "
                                  f"Charge: {load:.1f}% - Anomalie détectée")
                    else:  # critical
                        if alert["number"] < 4:
                            message = (f"🔥 ALERTE CRITIQUE #{alert['number']}/4 - {schedule['name']} - "
                                      f"Charge: {load:.1f}% - Intervention urgente")
                        else:
                            message = (f"🔥🔥 ALERTE CRITIQUE #{alert['number']}/4 - {schedule['name']} - "
                                      f"Charge: {load:.1f}% - RISQUE DE PANNE IMMINENT")
                    
                    # Créer l'alerte
                    alert_data = self._create_alert(
                        tr_id=tr_id,
                        alert_type=alert["type"],
                        message=message,
                        zone=schedule["zone"],
                        load=load,
                        warning_number=alert.get("number") if alert["type"] == "warning" else None,
                        critical_number=alert.get("number") if alert["type"] == "critical" else None
                    )
                    
                    alerts.append(alert_data)
                    alert["sent"] = True
                    
                    # Log dans la console
                    timestamp = f"[{minutes:02d}:{secondes:02d}]"
                    if alert["type"] == "warning":
                        print(f"\n{timestamp} ⚠️  WARNING #{alert['number']}/3 envoyé pour {tr_id} - Charge: {load:.1f}%")
                    else:
                        if alert["number"] < 4:
                            print(f"\n{timestamp} 🔥 CRITIQUE #{alert['number']}/4 envoyé pour {tr_id} - Charge: {load:.1f}%")
                        else:
                            print(f"\n{timestamp} 🔥🔥 CRITIQUE ULTIME #{alert['number']}/4 envoyé pour {tr_id} - Charge: {load:.1f}% - RISQUE DE PANNE")
        
        return alerts

    def _create_alert(self, tr_id, alert_type, message, zone, load, 
                     warning_number=None, critical_number=None) -> Dict[str, Any]:
        """Crée une alerte formatée"""
        self._alert_counter += 1
        alert_id = f"ALT-{str(self._alert_counter).zfill(6)}"
        
        # Calculer le nombre total d'alertes pour ce transformateur
        if alert_type == "warning":
            total_alerts = warning_number
        else:
            total_alerts = 3 + critical_number  # 3 warnings + X critiques
        
        return {
            "id": alert_id,
            "alert_type": alert_type,
            "category": "overload",
            "message": message,
            "zone": zone,
            "transformer_id": tr_id,
            "meter_id": None,
            "created_at": self._now(),
            "load_pct": load,
            "warning_count": warning_number,
            "critical_count": critical_number,
            "total_alerts": total_alerts
        }

    # ─── KPI SNAPSHOT ────────────────────────────────────────────────────────

    def generate_kpi_snapshot(
        self,
        tr_readings: List[Dict[str, Any]],
        alerts: List[Dict[str, Any]],
        network: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Génère un snapshot des KPI"""
        critical = sum(1 for a in alerts if a["alert_type"] == "critical")
        warning  = sum(1 for a in alerts if a["alert_type"] == "warning")
        overloaded = sum(1 for tr in tr_readings if tr["load_pct"] >= 90.0)

        phases_all = []
        for tr in tr_readings:
            phases_all += [tr["phase_a_amp"], tr["phase_b_amp"], tr["phase_c_amp"]]
        avg_ph = sum(phases_all) / len(phases_all) if phases_all else 1
        imbalance = ((max(phases_all) - min(phases_all)) / avg_ph * 100) if phases_all else 0

        return {
            "recorded_at":         self._now(),
            "total_meters":        sum(data["meters"] for data in TRANSFORMER_BASE.values()),
            "active_transformers": len(TRANSFORMER_BASE),
            "critical_alerts":     critical,
            "warning_alerts":      warning,
            "network_loss_pct":    network["loss_rate_pct"],
            "avg_voltage_v":       network["avg_voltage_v"],
            "imbalance_rate_pct":  round(imbalance, 2),
            "overloaded_tr_pct":   round(overloaded / len(TRANSFORMER_BASE) * 100, 1),
        }