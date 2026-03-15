import { useState, useEffect } from 'react'
import { Zap, AlertTriangle, Activity, TrendingUp, Gauge, BarChart3, Cpu, Globe } from 'lucide-react'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, RadialBarChart, RadialBar } from 'recharts'
import KpiCard from '../components/KpiCard'
import NetworkService from '../api/network'
import TransformerService from '../api/transformers'
import { useTheme } from '../context/ThemeContext'
import { Loader2, AlertCircle } from 'lucide-react'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 dark:bg-gray-950 border border-slate-700 rounded-lg p-2.5 shadow-xl text-xs font-mono">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</p>
        ))}
      </div>
    )
  }
  return null
}

export default function Dashboard() {
  const { isDark } = useTheme()
  const gridColor = isDark ? '#1f2937' : '#f1f5f9'
  const textColor = isDark ? '#6b7280' : '#94a3b8'
  
  // États pour les données API
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Données KPI - totalMeters supprimé
  const [kpiData, setKpiData] = useState({
    activeTransformers: 0,
    criticalAlerts: 0,
    networkLoss: 0,
    avgVoltage: 0,
    imbalanceRate: 0,
    overloadedTR: 0
  })
  
  // Données transformateurs
  const [transformers, setTransformers] = useState([])
  const [transformersReadings, setTransformersReadings] = useState([])
  
  // Données zones
  const [zoneData, setZoneData] = useState([])
  
  // Données flux réseau
  const [streamHistory, setStreamHistory] = useState([])
  const [latestStream, setLatestStream] = useState(null)
  
  // Streaming en temps réel
  const [tick, setTick] = useState(0)

  // Charger toutes les données au montage
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        // 1. Charger les KPI
        try {
          const kpiResponse = await NetworkService.getLatestKpi()
          if (kpiResponse?.data) {
            setKpiData({
              activeTransformers: kpiResponse.data.activeTransformers || 0,
              criticalAlerts: kpiResponse.data.criticalAlerts || 0,
              networkLoss: kpiResponse.data.networkLossPct || 0,
              avgVoltage: kpiResponse.data.avgVoltageV || 0,
              imbalanceRate: kpiResponse.data.imbalanceRatePct || 0,
              overloadedTR: kpiResponse.data.overloadedTrPct || 0
            })
          }
        } catch (kpiErr) {
          console.warn('⚠️ KPI non disponibles:', kpiErr)
        }
        
        // 2. Charger les transformateurs
        try {
          const transformersResponse = await TransformerService.getAllTransformers()
          if (transformersResponse?.data) {
            setTransformers(transformersResponse.data)
          }
          
          // Charger les dernières lectures des transformateurs
          const readingsResponse = await TransformerService.getLatestTransformersReadings()
          if (readingsResponse?.data) {
            setTransformersReadings(readingsResponse.data)
          }
        } catch (trErr) {
          console.warn('⚠️ Transformateurs non disponibles:', trErr)
        }
        
        // 3. Charger les zones
        try {
          const zonesResponse = await NetworkService.getAllZones()
          if (zonesResponse?.data) {
            const formattedZones = zonesResponse.data.map(zone => ({
              name: zone.name,
              load: zone.loadPct || 50,
              loss: zone.lossPct || 0
            }))
            setZoneData(formattedZones)
          }
        } catch (zonesErr) {
          console.warn('⚠️ Zones non disponibles:', zonesErr)
        }
        
        // 4. Charger l'historique des flux
        try {
          const now = new Date()
          const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
          const historyResponse = await NetworkService.getStreamHistory(yesterday, now)
          
          if (historyResponse?.data && historyResponse.data.length > 0) {
            const formatted = historyResponse.data.map(item => ({
              time: new Date(item.recordedAt).toLocaleTimeString('fr-FR', { 
                hour: '2-digit', 
                minute: '2-digit' 
              }),
              injection: item.injectionKw || 0,
              consommation: item.consumptionKw || 0,
              pertes: item.lossesKw || 0
            }))
            setStreamHistory(formatted)
          }
        } catch (historyErr) {
          console.warn('⚠️ Historique flux non disponible:', historyErr)
        }
        
        // 5. Charger le dernier flux en temps réel
        try {
          const latestResponse = await NetworkService.getLatestStream()
          if (latestResponse?.data) {
            setLatestStream(latestResponse.data)
          }
        } catch (latestErr) {
          console.warn('⚠️ Dernier flux non disponible:', latestErr)
        }
        
      } catch (err) {
        console.error('❌ Erreur chargement dashboard:', err)
        setError('Erreur de chargement des données')
      } finally {
        setLoading(false)
      }
    }
    
    fetchDashboardData()
    
    // Mettre en place le rafraîchissement périodique
    const interval = setInterval(() => {
      refreshData()
    }, 30000) // Rafraîchir toutes les 30 secondes
    
    return () => clearInterval(interval)
  }, [])

  // Streaming en temps réel (toutes les 2 secondes)
  useEffect(() => {
    const streamInterval = setInterval(async () => {
      try {
        const latestResponse = await NetworkService.getLatestStream()
        if (latestResponse?.data) {
          setLatestStream(latestResponse.data)
          
          // Ajouter au streamHistory
          setStreamHistory(prev => {
            const newPoint = {
              time: new Date(latestResponse.data.recordedAt).toLocaleTimeString('fr-FR', { 
                hour: '2-digit', 
                minute: '2-digit',
                second: '2-digit'
              }),
              injection: latestResponse.data.injectionKw || 0,
              consommation: latestResponse.data.consumptionKw || 0,
              pertes: latestResponse.data.lossesKw || 0
            }
            return [...prev.slice(-19), newPoint]
          })
          
          setTick(t => t + 1)
        }
      } catch (err) {
        console.warn('⚠️ Erreur streaming:', err)
      }
    }, 2000)
    
    return () => clearInterval(streamInterval)
  }, [])

  // Fonction pour rafraîchir les données
  const refreshData = async () => {
    try {
      // Rafraîchir les KPI
      const kpiResponse = await NetworkService.getLatestKpi()
      if (kpiResponse?.data) {
        setKpiData({
          activeTransformers: kpiResponse.data.activeTransformers || 0,
          criticalAlerts: kpiResponse.data.criticalAlerts || 0,
          networkLoss: kpiResponse.data.networkLossPct || 0,
          avgVoltage: kpiResponse.data.avgVoltageV || 0,
          imbalanceRate: kpiResponse.data.imbalanceRatePct || 0,
          overloadedTR: kpiResponse.data.overloadedTrPct || 0
        })
      }
      
      // Rafraîchir les transformateurs
      const readingsResponse = await TransformerService.getLatestTransformersReadings()
      if (readingsResponse?.data) {
        setTransformersReadings(readingsResponse.data)
      }
      
    } catch (err) {
      console.warn('⚠️ Erreur rafraîchissement:', err)
    }
  }

  // Calculer les statistiques des transformateurs
  const getTransformerStats = () => {
    const stats = { critical: 0, warning: 0, normal: 0 }
    
    transformersReadings.forEach(reading => {
      const load = reading.loadPct || 0
      if (load >= 90) stats.critical++
      else if (load >= 75) stats.warning++
      else stats.normal++
    })
    
    // Si pas de lectures, utiliser les transformateurs
    if (transformersReadings.length === 0) {
      transformers.forEach(tr => {
        if (tr.status === 'critical') stats.critical++
        else if (tr.status === 'warning') stats.warning++
        else stats.normal++
      })
    }
    
    return stats
  }

  const trStatus = getTransformerStats()
  
  const pieData = [
    { name: 'Critique', value: trStatus.critical },
    { name: 'Attention', value: trStatus.warning },
    { name: 'Normal', value: trStatus.normal },
  ]

  // Préparer les données pour la liste des transformateurs
  const transformerList = transformersReadings.length > 0 
    ? transformersReadings.map(reading => ({
        id: reading.transformerId,
        name: reading.transformerName || `TR-${reading.transformerId}`,
        zone: reading.zone || 'Inconnue',
        load: reading.loadPct || 0,
        status: reading.loadPct >= 90 ? 'critical' : reading.loadPct >= 75 ? 'warning' : 'normal'
      }))
    : transformers

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-slate-400">Chargement du tableau de bord...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center">
        <AlertCircle size={32} className="text-red-500 mx-auto mb-3" />
        <p className="text-red-500 text-sm mb-2">Erreur de chargement</p>
        <p className="text-slate-400 text-xs">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* KPI Cards - 7 cards au lieu de 8 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3">
        {/* KPI "Compteurs Actifs" supprimé */}
        <KpiCard 
          label="Transformateurs" 
          value={kpiData.activeTransformers} 
          unit="" 
          icon={Zap} 
          color="blue" 
          sub={`${zoneData.length} zones surveillées`} 
        />
        <KpiCard 
          label="Alertes Critiques" 
          value={kpiData.criticalAlerts} 
          unit="" 
          icon={AlertTriangle} 
          color="red" 
          trend="up" 
          sub="Non acquittées" 
        />
        <KpiCard 
          label="Pertes Réseau BT" 
          value={kpiData.networkLoss} 
          unit="%" 
          icon={TrendingUp} 
          color="orange" 
          trend="up" 
          sub="+0.3% cette heure" 
        />
        <KpiCard 
          label="Tension Moy." 
          value={kpiData.avgVoltage} 
          unit="V" 
          icon={Activity} 
          color="blue" 
          sub="Seuil: 207–253V" 
        />
        <KpiCard 
          label="Déséquilibre" 
          value={kpiData.imbalanceRate} 
          unit="%" 
          icon={Gauge} 
          color="amber" 
          trend="up" 
          sub="Seuil: 20%" 
        />
        <KpiCard 
          label="TR en Surcharge" 
          value={`${kpiData.overloadedTR}%`} 
          unit="" 
          icon={BarChart3} 
          color="red" 
          sub={`${trStatus.critical}/${transformers.length} transformateurs`} 
        />
        <KpiCard 
          label="Zones Couvertes" 
          value={zoneData.length} 
          unit="" 
          icon={Globe} 
          color="violet" 
          sub="100% réseau BT" 
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Streaming Chart - Données API en temps réel */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Flux Énergie Temps Réel</h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">Injection / Consommation / Pertes (kW)</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-emerald-500 font-mono">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              STREAMING
            </span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={streamHistory} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="gInj" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gCons" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gPertes" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: textColor }} />
              <YAxis tick={{ fontSize: 10, fill: textColor }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="injection" name="Injection" stroke="#10b981" fill="url(#gInj)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="consommation" name="Consommation" stroke="#3b82f6" fill="url(#gCons)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="pertes" name="Pertes" stroke="#f59e0b" fill="url(#gPertes)" strokeWidth={1.5} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Transformer Status Pie - Données API */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">État Transformateurs</h3>
          <p className="text-xs text-slate-400 font-mono mb-3">Distribution statuts</p>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={3} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={['#ef4444','#f59e0b','#10b981'][index]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {[
              { label: 'Critique', val: trStatus.critical, color: 'bg-red-500' },
              { label: 'Attention', val: trStatus.warning, color: 'bg-amber-500' },
              { label: 'Normal', val: trStatus.normal, color: 'bg-emerald-500' }
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${s.color}`} />
                  <span className="text-slate-500 dark:text-slate-400">{s.label}</span>
                </div>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{s.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Zone Load Bar Chart - Données API */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Charge par Zone (%)</h3>
          <p className="text-xs text-slate-400 font-mono mb-3">Seuil critique: 90%</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={zoneData} margin={{ top: 0, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: textColor }} interval={0} angle={-20} textAnchor="end" height={40} />
              <YAxis tick={{ fontSize: 10, fill: textColor }} domain={[0, 100]} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="load" name="Charge %" radius={[4, 4, 0, 0]}>
                {zoneData.map((entry, index) => (
                  <Cell key={index} fill={entry.load >= 90 ? '#ef4444' : entry.load >= 75 ? '#f59e0b' : '#10b981'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Transformer Table - Données API */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Transformateurs — Aperçu</h3>
          <div className="space-y-2 overflow-y-auto max-h-48">
            {transformerList.slice(0, 6).map(tr => (
              <div key={tr.id} className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-gray-800/50">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${tr.status === 'critical' ? 'bg-red-500 animate-pulse' : tr.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">{tr.name}</p>
                  <p className="text-xs text-slate-400 font-mono">{tr.zone}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-sm font-bold font-mono ${tr.load >= 90 ? 'text-red-500' : tr.load >= 75 ? 'text-amber-500' : 'text-emerald-500'}`}>{tr.load}%</p>
                  <div className="w-16 h-1.5 bg-slate-200 dark:bg-gray-700 rounded-full mt-1">
                    <div
                      className={`h-full rounded-full transition-all ${tr.load >= 90 ? 'bg-red-500' : tr.load >= 75 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${tr.load}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {transformerList.length === 0 && (
              <p className="text-center text-slate-400 py-4">Aucun transformateur disponible</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}