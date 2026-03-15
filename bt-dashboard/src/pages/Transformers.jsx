import { useState, useEffect } from 'react'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import { Zap, Thermometer, GitBranch, Users, Loader2, AlertCircle } from 'lucide-react'
import TransformerService from '../api/transformers'
import { useTheme } from '../context/ThemeContext'

const statusLabel = { critical: 'Critique', warning: 'Attention', normal: 'Normal' }
const statusColor = {
  critical: 'text-red-500 bg-red-500/10 border-red-500/30',
  warning: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
  normal: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
}
const barColor = (val) => val >= 90 ? '#ef4444' : val >= 75 ? '#f59e0b' : '#10b981'

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 shadow-xl text-xs font-mono">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: {Number(p.value).toFixed(1)}</p>
        ))}
      </div>
    )
  }
  return null
}

export default function Transformers() {
  const { isDark } = useTheme()
  const gridColor = isDark ? '#1f2937' : '#f1f5f9'
  const textColor = isDark ? '#6b7280' : '#94a3b8'
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [transformers, setTransformers] = useState([])
  const [transformersReadings, setTransformersReadings] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        const transformersResponse = await TransformerService.getAllTransformers()
        
        if (!transformersResponse?.data) {
          throw new Error('Format de réponse invalide')
        }
        
        const readingsResponse = await TransformerService.getLatestTransformersReadings()
        const readings = readingsResponse?.data || []
        setTransformersReadings(readings)
        
        const transformed = transformersResponse.data.map(tr => {
          const reading = readings.find(r => r.transformerId === tr.id) || {}
          const load = reading.loadPct || 0
          
          let status = 'normal'
          if (load >= 90) status = 'critical'
          else if (load >= 75) status = 'warning'
          
          const phases = [
            reading.phaseAAmp || 0,
            reading.phaseBAmp || 0,
            reading.phaseCAmp || 0
          ]
          
          return {
            id: tr.id,
            name: tr.name || `Transformateur ${tr.id}`,
            zone: tr.zone || 'Non définie',
            capacity: tr.capacityKva || 0,
            load: load,
            status: status,
            voltage: reading.voltageV || 0,
            meters: tr.metersCount || 0,
            phases: phases,
            transformerId: tr.id,
            lastReading: reading
          }
        })
        
        if (transformed.length === 0) {
          throw new Error('Aucun transformateur disponible')
        }
        
        setTransformers(transformed)
        setSelected(transformed[0])
        
      } catch (err) {
        console.error('❌ Erreur chargement transformateurs:', err)
        setError(err.message || 'Erreur de chargement des données')
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
    
    const interval = setInterval(refreshData, 30000)
    
    return () => clearInterval(interval)
  }, [])

  const refreshData = async () => {
    try {
      const readingsResponse = await TransformerService.getLatestTransformersReadings()
      if (readingsResponse?.data) {
        setTransformersReadings(readingsResponse.data)
        
        setTransformers(prev => prev.map(tr => {
          const reading = readingsResponse.data.find(r => r.transformerId === tr.id)
          if (reading) {
            const load = reading.loadPct || tr.load
            let status = 'normal'
            if (load >= 90) status = 'critical'
            else if (load >= 75) status = 'warning'
            
            return {
              ...tr,
              load: load,
              status: status,
              voltage: reading.voltageV || tr.voltage,
              phases: [
                reading.phaseAAmp || tr.phases[0],
                reading.phaseBAmp || tr.phases[1],
                reading.phaseCAmp || tr.phases[2]
              ],
              lastReading: reading
            }
          }
          return tr
        }))
        
        if (selected) {
          const updatedSelected = transformers.find(t => t.id === selected.id)
          if (updatedSelected) {
            setSelected(updatedSelected)
          }
        }
      }
    } catch (err) {
      console.warn('⚠️ Erreur rafraîchissement:', err)
    }
  }

  const calculateImbalance = (phases) => {
    if (!phases || phases.every(p => p === 0)) return '0.0'
    const avg = (phases[0] + phases[1] + phases[2]) / 3
    if (avg === 0) return '0.0'
    const imbalance = ((Math.max(...phases) - Math.min(...phases)) / avg * 100)
    return imbalance.toFixed(1)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-slate-400">Chargement des transformateurs...</p>
        </div>
      </div>
    )
  }

  if (error || transformers.length === 0) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 text-center">
        <AlertCircle size={32} className="text-amber-500 mx-auto mb-3" />
        <p className="text-amber-600 dark:text-amber-400 text-sm mb-2">
          {error || 'Aucun transformateur disponible'}
        </p>
        <p className="text-slate-400 text-xs">Vérifiez que le serveur est accessible</p>
      </div>
    )
  }

  const radarData = selected ? [
    { metric: 'Phase A', value: selected.phases[0] || 0 },
    { metric: 'Phase B', value: selected.phases[1] || 0 },
    { metric: 'Phase C', value: selected.phases[2] || 0 },
    { metric: 'Charge', value: selected.load },
    { metric: 'Tension', value: selected.voltage ? Math.min(100, (selected.voltage / 253) * 100) : 0 },
  ] : []

  const imbalance = selected ? calculateImbalance(selected.phases) : '0.0'

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Transformer List - Hauteur réduite pour s'aligner */}
        <div className="xl:col-span-1 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 px-1 mb-2 flex-shrink-0">
            Transformateurs ({transformers.length})
          </h3>
          
          {/* Conteneur avec hauteur fixe réduite */}
          <div className="overflow-y-auto pr-1 space-y-2" style={{ maxHeight: '520px' }}>
            {transformers.map(tr => (
              <button
                key={tr.id}
                onClick={() => setSelected(tr)}
                className={`w-full text-left p-3 rounded-xl border transition-all duration-200 ${
                  selected?.id === tr.id
                    ? 'bg-emerald-500/10 border-emerald-500/50 dark:bg-emerald-500/10'
                    : 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-800 hover:border-emerald-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate pr-2">
                    {tr.name}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${statusColor[tr.status]}`}>
                    {statusLabel[tr.status]}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono truncate pr-2">{tr.zone}</span>
                  <span className="font-mono font-bold" style={{ color: barColor(tr.load) }}>
                    {Math.round(tr.load)}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 bg-slate-100 dark:bg-gray-800 rounded-full">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${tr.load}%`, backgroundColor: barColor(tr.load) }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Detail Panel */}
        <div className="xl:col-span-2 space-y-3">
          {/* Header */}
          <div className={`bg-white dark:bg-gray-900 rounded-xl p-4 border ${statusColor[selected?.status]}`}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{selected?.name}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {selected?.id} · {selected?.zone}
                </p>
              </div>
              <span className={`text-sm px-3 py-1 rounded-full border font-medium ${statusColor[selected?.status]}`}>
                {statusLabel[selected?.status]}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {[
                { label: 'Capacité', value: selected?.capacity ? `${selected.capacity} kVA` : 'N/A', icon: Zap },
                { label: 'Charge actuelle', value: selected?.load ? `${Math.round(selected.load)}%` : 'N/A', icon: Thermometer },
                { label: 'Tension', value: selected?.voltage ? `${selected.voltage} V` : 'N/A', icon: GitBranch },
                { label: 'Compteurs', value: selected?.meters || 'N/A', icon: Users },
              ].map(s => (
                <div key={s.label} className="bg-slate-50 dark:bg-gray-800/50 rounded-lg p-2.5">
                  <p className="text-xs text-slate-400">{s.label}</p>
                  <p className="text-base font-bold font-mono text-slate-700 dark:text-slate-200 mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Phases Radar */}
            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Radar Phases & Charge</h3>
              <p className={`text-xs font-mono mb-3 ${Number(imbalance) > 20 ? 'text-red-500' : 'text-emerald-500'}`}>
                Déséquilibre: {imbalance}% {Number(imbalance) > 20 ? '⚠️' : '✓'}
              </p>
              {selected && (
                <ResponsiveContainer width="100%" height={160}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke={gridColor} />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: textColor }} />
                    <Radar name="Valeur" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Phase bars */}
            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Courant par Phase (A)</h3>
              {selected && (
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={[
                    { phase: 'Phase A', value: selected.phases[0] || 0 },
                    { phase: 'Phase B', value: selected.phases[1] || 0 },
                    { phase: 'Phase C', value: selected.phases[2] || 0 },
                  ]} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="phase" tick={{ fontSize: 11, fill: textColor }} />
                    <YAxis tick={{ fontSize: 10, fill: textColor }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Courant A" radius={[6, 6, 0, 0]}>
                      {[0, 1, 2].map(i => (
                        <Cell key={i} fill={barColor(selected.phases[i] || 0)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Alerts */}
          {selected && selected.status !== 'normal' && (
            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Anomalies Détectées</h3>
              <div className="space-y-2">
                {selected.load >= 90 && (
                  <div className="flex items-start gap-3 p-2.5 bg-red-500/5 dark:bg-red-500/10 rounded-lg border border-red-500/20">
                    <span className="text-red-500 mt-0.5">🔴</span>
                    <div>
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">Surcharge détectée</p>
                      <p className="text-xs text-slate-400 font-mono">
                        Charge {Math.round(selected.load)}% {'>'} seuil 90% · Action requise
                      </p>
                    </div>
                  </div>
                )}
                {Number(imbalance) > 20 && (
                  <div className="flex items-start gap-3 p-2.5 bg-amber-500/5 dark:bg-amber-500/10 rounded-lg border border-amber-500/20">
                    <span className="text-amber-500 mt-0.5">🟠</span>
                    <div>
                      <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Déséquilibre phases ≥ 20%</p>
                      <p className="text-xs text-slate-400 font-mono">
                        Index: {imbalance}% · Vérifier équilibrage charge
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}