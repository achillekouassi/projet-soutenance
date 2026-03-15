# CIE Smart Grid — Dashboard Surveillance Réseau BT

Plateforme de surveillance intelligente du réseau Basse Tension avec architecture Streaming.

## 🚀 Installation & Démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer en mode développement
npm run dev

# 3. Ouvrir dans le navigateur
# http://localhost:5173
```

## 📦 Build Production

```bash
npm run build
npm run preview
```

## 🏗️ Architecture

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Graphiques**: Recharts
- **Icônes**: Lucide React
- **Mode sombre/clair**: via Tailwind `darkMode: 'class'`
- **Données**: Simulées (remplacez par l'API FastAPI réelle)

## 📱 Fonctionnalités

- ✅ Dashboard temps réel avec KPIs
- ✅ Flux Kafka simulé (streaming live)
- ✅ Gestion des transformateurs avec radar de phases
- ✅ Système d'alertes avec acquittement
- ✅ Analytique et détection d'anomalies (Z-score)
- ✅ Topologie réseau SVG interactive
- ✅ Sécurité et journal d'accès
- ✅ Mode clair / sombre
- ✅ Sidebar collapsible
- ✅ Design responsive (mobile, tablette, desktop)

## 🔗 Intégration Backend

Pour connecter au vrai backend FastAPI :
- Remplacer les données dans `src/data/mockData.js` par des appels `fetch()`
- WebSocket pour les flux temps réel : `ws://api.cie.ci/ws`
- REST API : `https://api.cie.ci/v1/...`
