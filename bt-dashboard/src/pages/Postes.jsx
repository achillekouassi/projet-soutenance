import { useState, useEffect } from 'react'
import { 
  MapPin, 
  Zap, 
  Activity, 
  Search, 
  Filter,
  Eye,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  X,
  BarChart3,
  Thermometer,
  Users,
  AlertTriangle,
  Battery,
  Gauge,
  Grid
} from 'lucide-react'
import TransformerService from '../api/transformers'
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

// Couleurs et labels pour les statuts
const statusColor = {
  critical: 'text-red-500 bg-red-500/10 border-red-500/30',
  warning: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
  normal: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
}

const statusDot = {
  critical: 'bg-red-500 animate-pulse',
  warning: 'bg-amber-500',
  normal: 'bg-emerald-500',
}

const statusLabel = {
  critical: 'Critique',
  warning: 'Attention',
  normal: 'Normal'
}

// Modal de détails d'un poste avec ses compteurs
const PosteDetailModal = ({ poste, onClose }) => {
  const [meters, setMeters] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedMeter, setSelectedMeter] = useState(null)
  const [showMeterModal, setShowMeterModal] = useState(false)
  const [readings, setReadings] = useState([])
  const [readingsLoading, setReadingsLoading] = useState(false)
  const [timeRange, setTimeRange] = useState('24h')

  useEffect(() => {
    if (poste) {
      loadMeters()
    }
  }, [poste])

  const loadMeters = async () => {
    setLoading(true)
    try {
      const response = await TransformerService.getMetersByTransformerId(poste.id)
      setMeters(response.data || [])
    } catch (error) {
      console.error('❌ Erreur chargement compteurs:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMeterReadings = async (meterId, range = timeRange) => {
    setReadingsLoading(true)
    try {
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

  const handleViewMeter = async (meter) => {
    setSelectedMeter(meter)
    setShowMeterModal(true)
    await loadMeterReadings(meter.id, timeRange)
  }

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

  const getVoltageStatus = (voltage) => {
    if (!voltage) return 'normal'
    if (voltage < 207 || voltage > 253) return 'critical'
    if (voltage < 215 || voltage > 240) return 'warning'
    return 'normal'
  }

  const getLatestReading = (meter) => {
    if (!meter.readings || meter.readings.length === 0) return null
    return meter.readings[0]
  }

  return ReactDOM.createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl relative animate-fade-in-up">
        {/* En-tête */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Zap size={20} className="text-emerald-500" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
                {poste.name}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                {poste.id} · {poste.zone}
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

        {/* Corps */}
        <div className="p-6 space-y-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          {/* Infos du poste avec statut */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Capacité</p>
              <p className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {poste.capacityKva} kVA
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Tension</p>
              <p className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {poste.voltageHv}/{poste.voltageLv}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Compteurs</p>
              <p className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {meters.length}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Charge</p>
              <p className={`text-lg font-bold font-mono ${
                poste.status === 'critical' ? 'text-red-500' :
                poste.status === 'warning' ? 'text-amber-500' :
                'text-emerald-500'
              }`}>
                {poste.loadPct || 0}%
              </p>
            </div>
            <div className={`rounded-lg p-3 ${statusColor[poste.status]}`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">Statut</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${statusDot[poste.status]}`} />
                <p className="text-lg font-bold font-mono">
                  {statusLabel[poste.status]}
                </p>
              </div>
            </div>
          </div>

          {/* Liste des compteurs */}
          <div>
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Gauge size={16} className="text-emerald-500" />
              Compteurs associés ({meters.length})
            </h4>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 size={32} className="animate-spin text-emerald-500" />
              </div>
            ) : meters.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Gauge size={32} className="mx-auto mb-2 opacity-40" />
                <p>Aucun compteur associé à ce poste</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-gray-800/50 border-b border-slate-200 dark:border-gray-700">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Compteur</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Tension</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Courant</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Puissance</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Dernier relevé</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                    {meters.map((meter) => {
                      const latestReading = getLatestReading(meter)
                      const voltageStatus = getVoltageStatus(latestReading?.voltage)
                      
                      return (
                        <tr key={meter.id} className="hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${meter.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                              <span className="font-mono text-sm text-slate-800 dark:text-white">
                                {meter.id}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {latestReading ? (
                              <span className={`text-sm font-mono ${
                                voltageStatus === 'critical' ? 'text-red-500' :
                                voltageStatus === 'warning' ? 'text-amber-500' :
                                'text-emerald-500'
                              }`}>
                                {latestReading.voltage} V
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {latestReading ? (
                              <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                                {latestReading.currentAmp} A
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {latestReading ? (
                              <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                                {latestReading.powerKw} kW
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {latestReading ? (
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {formatDateTime(latestReading.recordedAt)}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Jamais</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleViewMeter(meter)}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                              title="Voir détails"
                            >
                              <Eye size={16} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Pied */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-slate-200 dark:border-gray-800 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-white dark:bg-gray-800 border border-slate-300 dark:border-gray-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>

      {/* Modal de détails du compteur */}
      {showMeterModal && selectedMeter && (
        <MeterDetailModal
          meter={selectedMeter}
          readings={readings}
          readingsLoading={readingsLoading}
          timeRange={timeRange}
          onClose={() => setShowMeterModal(false)}
          onTimeRangeChange={(range) => {
            setTimeRange(range)
            loadMeterReadings(selectedMeter.id, range)
          }}
          onLoadReadings={loadMeterReadings}
        />
      )}
    </div>,
    document.body
  )
}

// Composant Modal pour les détails du compteur (réutilisé)
const MeterDetailModal = ({ meter, readings, readingsLoading, timeRange, onClose, onTimeRangeChange, onLoadReadings }) => {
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

  const getVoltageStatus = (voltage) => {
    if (!voltage) return 'normal'
    if (voltage < 207 || voltage > 253) return 'critical'
    if (voltage < 215 || voltage > 240) return 'warning'
    return 'normal'
  }

  const prepareChartData = () => {
    if (!readings || readings.length === 0) return { datasets: [] }

    const sortedReadings = [...readings].sort((a, b) => 
      new Date(a.recordedAt) - new Date(b.recordedAt)
    )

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
          data: sortedReadings.map(r => r.voltage ? parseFloat(r.voltage) : null),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'y',
        },
        {
          label: 'Puissance (kW)',
          data: sortedReadings.map(r => r.powerKw ? parseFloat(r.powerKw) : null),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'y1',
        },
        {
          label: 'Courant (A)',
          data: sortedReadings.map(r => r.currentAmp ? parseFloat(r.currentAmp) : null),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'y2',
        }
      ]
    }
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: { color: '#94a3b8', usePointStyle: true, pointStyle: 'circle', font: { size: 11 } }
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
      x: { grid: { display: false }, ticks: { color: '#64748b' } },
      y: {
        type: 'linear', display: true, position: 'left',
        grid: { color: '#334155' }, ticks: { color: '#10b981' },
        title: { display: true, text: 'Tension (V)', color: '#10b981' },
        min: 180, max: 260
      },
      y1: {
        type: 'linear', display: true, position: 'right',
        grid: { drawOnChartArea: false }, ticks: { color: '#f59e0b' },
        title: { display: true, text: 'Puissance (kW)', color: '#f59e0b' },
        min: 0, max: 10
      },
      y2: {
        type: 'linear', display: false, position: 'right',
        grid: { drawOnChartArea: false }, ticks: { color: '#3b82f6' },
        title: { display: true, text: 'Courant (A)', color: '#3b82f6' }
      }
    }
  }

  const hasValidData = readings && readings.length > 0

  return ReactDOM.createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${meter.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white font-mono">{meter.id}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{meter.zone}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 130px)' }}>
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
                  <p>Aucune donnée disponible</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// Page principale des Postes
export default function Postes() {
  const [transformers, setTransformers] = useState([])
  const [filteredTransformers, setFilteredTransformers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedZone, setSelectedZone] = useState('all')
  const [selectedPoste, setSelectedPoste] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [transformersReadings, setTransformersReadings] = useState([])
  const pageSize = 15

  const zones = [
    'Abidjan', 'Yamoussoukro', 'Bouaké', 'Daloa', 'Korhogo',
    'Dimbokro', 'San-Pédro', 'Man', 'Gagnoa', 'Odienné', 'Bondoukou'
  ]

  // Fonction pour déterminer le statut d'un poste basé sur sa charge
  const getPosteStatus = (poste) => {
    // Chercher la lecture correspondante
    const reading = transformersReadings.find(r => r.transformerId === poste.id)
    const load = reading?.loadPct || 0
    
    if (load >= 90) return 'critical'
    if (load >= 75) return 'warning'
    return 'normal'
  }

  // Fonction pour obtenir la charge du poste
  const getPosteLoad = (poste) => {
    const reading = transformersReadings.find(r => r.transformerId === poste.id)
    return reading?.loadPct || 0
  }

  useEffect(() => {
    fetchTransformers()
  }, [page])

  useEffect(() => {
    if (!transformers.length) {
      setFilteredTransformers([])
      return
    }

    let filtered = [...transformers]

    if (selectedZone !== 'all') {
      filtered = filtered.filter(t => t.zone === selectedZone)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(t => 
        t.name?.toLowerCase().includes(term) ||
        t.id.toLowerCase().includes(term) ||
        t.zone?.toLowerCase().includes(term)
      )
    }

    setFilteredTransformers(filtered)
  }, [transformers, selectedZone, searchTerm])

  const fetchTransformers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const transformersResponse = await TransformerService.getAllTransformers()
      
      // Charger les dernières lectures
      const readingsResponse = await TransformerService.getLatestTransformersReadings()
      setTransformersReadings(readingsResponse?.data || [])
      
      if (transformersResponse?.data) {
        setTransformers(transformersResponse.data)
        setFilteredTransformers(transformersResponse.data)
        setTotalElements(transformersResponse.data.length)
        setTotalPages(Math.ceil(transformersResponse.data.length / pageSize))
      } else {
        setTransformers([])
        setFilteredTransformers([])
      }
      
    } catch (err) {
      console.error('❌ Erreur chargement postes:', err)
      setError(err.error || 'Impossible de charger les postes')
      setTransformers([])
      setFilteredTransformers([])
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetails = (poste) => {
    // Ajouter le statut et la charge au poste avant de l'envoyer au modal
    const posteWithStatus = {
      ...poste,
      status: getPosteStatus(poste),
      loadPct: getPosteLoad(poste)
    }
    setSelectedPoste(posteWithStatus)
    setShowDetailModal(true)
  }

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
          <p className="text-sm text-slate-500 dark:text-slate-400">Chargement des postes sources...</p>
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
            <Grid size={24} className="text-emerald-500" />
            Postes Sources
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {totalElements} postes sources sur le réseau
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchTransformers}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-600 dark:text-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
            title="Rafraîchir"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Rafraîchir</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Statistiques des statuts */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
          <span className="w-2 h-2 bg-red-500 rounded-full inline-block animate-pulse mr-2" />
          <span className="text-xs text-slate-500 dark:text-slate-400">Critiques</span>
          <p className="text-xl font-bold text-red-500 font-mono">
            {transformers.filter(t => getPosteStatus(t) === 'critical').length}
          </p>
        </div>
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-center">
          <span className="w-2 h-2 bg-amber-500 rounded-full inline-block mr-2" />
          <span className="text-xs text-slate-500 dark:text-slate-400">Attention</span>
          <p className="text-xl font-bold text-amber-500 font-mono">
            {transformers.filter(t => getPosteStatus(t) === 'warning').length}
          </p>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-center">
          <span className="w-2 h-2 bg-emerald-500 rounded-full inline-block mr-2" />
          <span className="text-xs text-slate-500 dark:text-slate-400">Normaux</span>
          <p className="text-xl font-bold text-emerald-500 font-mono">
            {transformers.filter(t => getPosteStatus(t) === 'normal').length}
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par nom, ID, zone..."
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
          <span>{filteredTransformers.length} postes affichés</span>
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

      {/* Tableau des postes avec statut */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden shadow-sm">
        {filteredTransformers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <ZapOff size={32} className="text-slate-400 dark:text-slate-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Aucun poste trouvé</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Aucun poste ne correspond à vos critères de recherche
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-gray-800/50 border-b border-slate-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Poste</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Zone</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Capacité</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tension</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Compteurs</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {filteredTransformers
                  .slice(page * pageSize, (page + 1) * pageSize)
                  .map((poste) => {
                    const status = getPosteStatus(poste)
                    return (
                      <tr key={poste.id} className="hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${statusDot[status]}`} />
                            <span className={`text-xs font-mono ${
                              status === 'critical' ? 'text-red-500' :
                              status === 'warning' ? 'text-amber-500' :
                              'text-emerald-500'
                            }`}>
                              {statusLabel[status]}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white">
                              {poste.name}
                            </p>
                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                              {poste.id}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1">
                            <MapPin size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-600 dark:text-slate-300">{poste.zone}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                            {poste.capacityKva} kVA
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                            {poste.voltageHv}/{poste.voltageLv}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                            {poste.metersCount || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleViewDetails(poste)}
                            className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                            title="Voir les compteurs"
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
              Affichage {page * pageSize + 1} - {Math.min((page + 1) * pageSize, filteredTransformers.length)} sur {filteredTransformers.length} postes
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-2 text-slate-400 hover:text-emerald-600 disabled:opacity-50 rounded-lg"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Page {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                className="p-2 text-slate-400 hover:text-emerald-600 disabled:opacity-50 rounded-lg"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de détails */}
      {showDetailModal && selectedPoste && (
        <PosteDetailModal
          poste={selectedPoste}
          onClose={() => setShowDetailModal(false)}
        />
      )}
    </div>
  )
}