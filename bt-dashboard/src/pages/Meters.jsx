import { useState, useEffect } from 'react'
import { 
  Gauge, 
  Zap, 
  Activity, 
  Search, 
  Filter, 
  Download,
  Eye,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Calendar,
  TrendingUp,
  TrendingDown,
  MapPin,
  ZapOff,
  Battery,
  AlertTriangle,
  X,
  BarChart3
} from 'lucide-react'
import MeterService from '../api/meters'
import { Line } from 'react-chartjs-2'
import ReactDOM from 'react-dom'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

// Composant Modal séparé avec Portal - VERSION CORRIGÉE
const MeterDetailModal = ({ meter, readings, readingsLoading, timeRange, onClose, onTimeRangeChange, onLoadReadings }) => {
  // Formater la date
  const formatDateTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Calculer le statut basé sur la tension
  const getVoltageStatus = (voltage) => {
    if (!voltage) return 'normal'
    if (voltage < 207 || voltage > 253) return 'critical'
    if (voltage < 215 || voltage > 240) return 'warning'
    return 'normal'
  }

  // PRÉPARER LES DONNÉES POUR LE GRAPHIQUE - VERSION CORRIGÉE
  const prepareChartData = () => {
    // Vérifier qu'on a des lectures
    if (!readings || readings.length === 0) return null

    // Trier les lectures par date
    const sortedReadings = [...readings].sort((a, b) => 
      new Date(a.recordedAt) - new Date(b.recordedAt)
    )

    console.log("📊 Données pour le graphique:", sortedReadings)

    // Extraire les données numériques
    const voltageData = sortedReadings.map(r => r.voltage ? parseFloat(r.voltage) : null)
    const powerData = sortedReadings.map(r => r.powerKw ? parseFloat(r.powerKw) : null)
    const currentData = sortedReadings.map(r => r.currentAmp ? parseFloat(r.currentAmp) : null)

    return {
      labels: sortedReadings.map(r => {
        const date = new Date(r.recordedAt)
        return timeRange === '24h' 
          ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          : date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      }),
      datasets: [
        {
          label: 'Tension (V)',
          data: voltageData,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5,
          tension: 0.3,
          fill: false,
          yAxisID: 'y',
        },
        {
          label: 'Puissance (kW)',
          data: powerData,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5,
          tension: 0.3,
          fill: false,
          yAxisID: 'y1',
        },
        {
          label: 'Courant (A)',
          data: currentData,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5,
          tension: 0.3,
          fill: false,
          yAxisID: 'y2',
        }
      ]
    }
  }

  // OPTIONS DU GRAPHIQUE - VERSION SIMPLIFIÉE
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: '#94a3b8',
          usePointStyle: true,
          pointStyle: 'circle',
          font: { size: 11 }
        }
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f1f5f9',
        bodyColor: '#cbd5e1',
        borderColor: '#334155',
        borderWidth: 1,
      }
    },
    scales: {
      x: {
        grid: { display: false, color: '#334155' },
        ticks: { color: '#64748b' }
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        grid: { color: '#334155' },
        ticks: { color: '#10b981' },
        title: {
          display: true,
          text: 'Tension (V)',
          color: '#10b981'
        },
        min: 180,
        max: 260
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        grid: { drawOnChartArea: false },
        ticks: { color: '#f59e0b' },
        title: {
          display: true,
          text: 'Puissance (kW)',
          color: '#f59e0b'
        },
        min: 0,
        max: 10
      },
      y2: {
        type: 'linear',
        display: false,
        position: 'right',
        grid: { drawOnChartArea: false },
        ticks: { color: '#3b82f6' },
        title: {
          display: true,
          text: 'Courant (A)',
          color: '#3b82f6'
        }
      }
    }
  }

  // Vérifier si on a des données valides
  const hasValidData = readings && readings.length > 0 && 
    readings.some(r => r.voltage || r.powerKw || r.currentAmp)

  return ReactDOM.createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl relative animate-fade-in-up">
        {/* En-tête - sticky */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              meter.isActive ? 'bg-emerald-500' : 'bg-slate-400'
            }`} />
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white font-mono">
                {meter.id}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {meter.zone} · {meter.transformerId || 'Non assigné'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Corps du modal - scrollable */}
        <div className="p-6 space-y-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 130px)' }}>
          {/* Graphique */}
          <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <BarChart3 size={16} className="text-emerald-500" />
                Historique des mesures
              </h4>
              <div className="flex items-center gap-2">
                {['24h', '7d', '30d'].map(range => (
                  <button
                    key={range}
                    onClick={() => onTimeRangeChange(range)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      timeRange === range
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white dark:bg-gray-900 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700'
                    }`}
                  >
                    {range === '24h' ? '24h' : range === '7d' ? '7 jours' : '30 jours'}
                  </button>
                ))}
              </div>
            </div>

            {readingsLoading ? (
              <div className="h-64 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-emerald-500" />
              </div>
            ) : hasValidData ? (
              <div className="h-64">
                <Line data={prepareChartData()} options={chartOptions} />
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">
                <div className="text-center">
                  <BarChart3 size={32} className="mx-auto mb-2 opacity-40" />
                  <p>Aucune donnée disponible pour cette période</p>
                </div>
              </div>
            )}
          </div>

          {/* Dernières mesures */}
          <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Activity size={16} className="text-emerald-500" />
              Dernières mesures
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-gray-700">
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Date</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Tension (V)</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Courant (A)</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Puissance (kW)</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Énergie (kWh)</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Facteur de puissance</th>
                    <th className="py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Fréquence (Hz)</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.slice(0, 10).map((reading, index) => {
                    const voltageStatus = getVoltageStatus(reading.voltage)
                    return (
                      <tr key={index} className="border-b border-slate-100 dark:border-gray-800 last:border-0">
                        <td className="py-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
                          {formatDateTime(reading.recordedAt)}
                        </td>
                        <td className="py-2">
                          <span className={`text-xs font-mono ${
                            voltageStatus === 'critical' ? 'text-red-500 font-bold' :
                            voltageStatus === 'warning' ? 'text-amber-500' :
                            'text-emerald-500'
                          }`}>
                            {reading.voltage}
                          </span>
                        </td>
                        <td className="py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                          {reading.currentAmp}
                        </td>
                        <td className="py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                          {reading.powerKw}
                        </td>
                        <td className="py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                          {reading.energyKwh}
                        </td>
                        <td className="py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                          {reading.powerFactor}
                        </td>
                        <td className="py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                          {reading.frequency}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Informations du compteur */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Installation</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {formatDateTime(meter.installedAt)}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Statut</p>
              <p className={`text-sm font-medium ${
                meter.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
              }`}>
                {meter.isActive ? 'Actif' : 'Inactif'}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Dernière communication</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {readings[0] ? formatDateTime(readings[0].recordedAt) : 'Jamais'}
              </p>
            </div>
          </div>
        </div>

        {/* Pied du modal - sticky bottom */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-slate-200 dark:border-gray-800 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function Meters() {
  const [meters, setMeters] = useState([])
  const [filteredMeters, setFilteredMeters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedZone, setSelectedZone] = useState('all')
  const [selectedMeter, setSelectedMeter] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [readings, setReadings] = useState([])
  const [readingsLoading, setReadingsLoading] = useState(false)
  const [timeRange, setTimeRange] = useState('24h')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 20

  // Zones disponibles
  const zones = [
    'Abidjan', 'Yamoussoukro', 'Bouaké', 'Daloa', 'Korhogo',
    'Dimbokro', 'San-Pédro', 'Man', 'Gagnoa', 'Odienné', 'Bondoukou'
  ]

  // Charger les compteurs
  useEffect(() => {
    fetchMeters()
  }, [page])

  // Filtrer les compteurs
  useEffect(() => {
    if (!meters.length) {
      setFilteredMeters([])
      return
    }

    let filtered = [...meters]

    if (selectedZone !== 'all') {
      filtered = filtered.filter(m => m.zone === selectedZone)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(m => 
        m.id.toLowerCase().includes(term) ||
        m.zone?.toLowerCase().includes(term) ||
        m.transformerId?.toLowerCase().includes(term)
      )
    }

    setFilteredMeters(filtered)
  }, [meters, selectedZone, searchTerm])

  const fetchMeters = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await MeterService.getAllMeters()
      
      if (response?.data) {
        setMeters(response.data)
        setFilteredMeters(response.data)
        setTotalElements(response.data.length)
        setTotalPages(Math.ceil(response.data.length / pageSize))
      } else {
        setMeters([])
        setFilteredMeters([])
      }
      
    } catch (err) {
      console.error('❌ Erreur chargement compteurs:', err)
      setError(err.error || 'Impossible de charger les compteurs')
      setMeters([])
      setFilteredMeters([])
    } finally {
      setLoading(false)
    }
  }

  // Charger les relevés d'un compteur
  const loadMeterReadings = async (meterId, range = timeRange) => {
    try {
      setReadingsLoading(true)
      
      const to = new Date()
      let from = new Date()
      
      switch (range) {
        case '24h':
          from.setHours(from.getHours() - 24)
          break
        case '7d':
          from.setDate(from.getDate() - 7)
          break
        case '30d':
          from.setDate(from.getDate() - 30)
          break
        default:
          from.setHours(from.getHours() - 24)
      }
      
      const response = await MeterService.getMeterReadingsHistory(meterId, from, to)
      setReadings(response.data || [])
      
    } catch (err) {
      console.error('❌ Erreur chargement relevés:', err)
      setReadings([])
    } finally {
      setReadingsLoading(false)
    }
  }

  // Ouvrir les détails d'un compteur
  const handleViewDetails = async (meter) => {
    setSelectedMeter(meter)
    setShowDetailModal(true)
    await loadMeterReadings(meter.id, timeRange)
  }

  // Changer la période et recharger les données
  const handleTimeRangeChange = (newRange) => {
    setTimeRange(newRange)
    if (selectedMeter) {
      loadMeterReadings(selectedMeter.id, newRange)
    }
  }

  // Obtenir le dernier relevé
  const getLatestReading = (meter) => {
    if (!meter.readings || meter.readings.length === 0) return null
    return meter.readings[0]
  }

  // Calculer le statut basé sur la tension
  const getVoltageStatus = (voltage) => {
    if (!voltage) return 'normal'
    if (voltage < 207 || voltage > 253) return 'critical'
    if (voltage < 215 || voltage > 240) return 'warning'
    return 'normal'
  }

  // Formater la date
  const formatDateTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading && page === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Chargement des compteurs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Gauge size={24} className="text-emerald-500" />
            Compteurs Électriques
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {totalElements} compteurs déployés sur le réseau
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchMeters}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-600 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
            title="Rafraîchir"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Rafraîchir</span>
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors shadow-sm shadow-emerald-500/25"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Exporter</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par ID, zone, transformateur..."
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <div className="sm:w-64 relative">
            <Filter size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg text-sm text-slate-800 dark:text-white appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="all">Toutes les zones</option>
              {zones.map(zone => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <span>{filteredMeters.length} compteurs affichés</span>
          {selectedZone !== 'all' && (
            <span className="flex items-center gap-1">
              • Zone: {selectedZone}
              <button
                onClick={() => setSelectedZone('all')}
                className="text-emerald-500 hover:text-emerald-600"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {searchTerm && (
            <span className="flex items-center gap-1">
              • Recherche: "{searchTerm}"
              <button
                onClick={() => setSearchTerm('')}
                className="text-emerald-500 hover:text-emerald-600"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Tableau des compteurs */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden shadow-sm">
        {filteredMeters.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <ZapOff size={32} className="text-slate-400 dark:text-slate-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Aucun compteur trouvé</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Aucun compteur ne correspond à vos critères de recherche
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-gray-800/50 border-b border-slate-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Compteur</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Zone</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Transformateur</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tension</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Courant</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Puissance</th>

                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {filteredMeters
                  .slice(page * pageSize, (page + 1) * pageSize)
                  .map((meter) => {
                    const latestReading = getLatestReading(meter)
                    const voltageStatus = getVoltageStatus(latestReading?.voltage)
                    
                    return (
                      <tr key={meter.id} className="hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${
                              meter.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                            }`} />
                            <div>
                              <p className="font-mono text-sm font-medium text-slate-800 dark:text-white">
                                {meter.id}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Installé le {formatDateTime(meter.installedAt)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1">
                            <MapPin size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-600 dark:text-slate-300">{meter.zone}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                            {meter.transformerId || 'Non assigné'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {latestReading ? (
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-mono font-medium ${
                                voltageStatus === 'critical' ? 'text-red-500' :
                                voltageStatus === 'warning' ? 'text-amber-500' :
                                'text-emerald-500'
                              }`}>
                                {latestReading.voltage} V
                              </span>
                              <span className={`w-2 h-2 rounded-full ${
                                voltageStatus === 'critical' ? 'bg-red-500 animate-pulse' :
                                voltageStatus === 'warning' ? 'bg-amber-500' :
                                'bg-emerald-500'
                              }`} />
                            </div>
                          ) : (
                            <span className="text-sm text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {latestReading ? (
                            <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                              {latestReading.currentAmp} A
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {latestReading ? (
                            <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                              {latestReading.powerKw} kW
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400">-</span>
                          )}
                        </td>
                    
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleViewDetails(meter)}
                            className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                            title="Voir détails"
                          >
                            <Eye size={18} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-gray-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Affichage {page * pageSize + 1} - {Math.min((page + 1) * pageSize, filteredMeters.length)} sur {filteredMeters.length} compteurs
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-2 text-slate-400 hover:text-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Page {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                className="p-2 text-slate-400 hover:text-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE DÉTAILS */}
      {showDetailModal && selectedMeter && (
        <MeterDetailModal
          meter={selectedMeter}
          readings={readings}
          readingsLoading={readingsLoading}
          timeRange={timeRange}
          onClose={() => setShowDetailModal(false)}
          onTimeRangeChange={handleTimeRangeChange}
          onLoadReadings={loadMeterReadings}
        />
      )}
    </div>
  )
}