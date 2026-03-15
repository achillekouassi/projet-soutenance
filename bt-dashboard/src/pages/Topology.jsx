import { useState, useEffect } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import TransformerService from '../api/transformers'
import NetworkService from '../api/network'

const statusColor = { critical: '#ef4444', warning: '#f59e0b', normal: '#10b981' }
const statusBg = { 
  critical: 'bg-red-500/10 border-red-500/30', 
  warning: 'bg-amber-500/10 border-amber-500/30', 
  normal: 'bg-emerald-500/10 border-emerald-500/30' 
}

// Calculer les positions pour afficher tous les transformateurs
const calculatePositions = (transformers) => {
  const COLS = 4 // 4 colonnes au lieu de 3
  const START_X = 80
  const START_Y = 80
  const COL_SPACING = 140
  const ROW_SPACING = 100
  
  return transformers.map((tr, index) => ({
    id: tr.id,
    x: START_X + (index % COLS) * COL_SPACING,
    y: START_Y + Math.floor(index / COLS) * ROW_SPACING
  }))
}

// Construire les connexions basées sur la logique métier
const buildConnections = (transformers) => {
  const connections = []
  if (transformers.length < 2) return connections
  
  // Connecter les transformateurs par zone
  const zones = [...new Set(transformers.map(t => t.zone))]
  zones.forEach(zone => {
    const zoneTrs = transformers.filter(t => t.zone === zone)
    for (let i = 0; i < zoneTrs.length - 1; i++) {
      connections.push([zoneTrs[i].id, zoneTrs[i + 1].id])
    }
  })
  
  // Connecter les zones entre elles (juste un exemple)
  for (let i = 0; i < Math.min(zones.length - 1, 3); i++) {
    const tr1 = transformers.find(t => t.zone === zones[i])
    const tr2 = transformers.find(t => t.zone === zones[i + 1])
    if (tr1 && tr2) {
      connections.push([tr1.id, tr2.id])
    }
  }
  
  return connections
}

export default function Topology() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [transformers, setTransformers] = useState([])
  const [transformersReadings, setTransformersReadings] = useState([])
  const [zoneData, setZoneData] = useState([])
  const [selected, setSelected] = useState(null)
  const [positions, setPositions] = useState([])
  const [connections, setConnections] = useState([])

  // Charger les données depuis l'API
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        // 1. Charger tous les transformateurs
        const transformersResponse = await TransformerService.getAllTransformers()
        
        if (!transformersResponse?.data) {
          throw new Error('Format de réponse invalide')
        }
        
        // 2. Charger les dernières lectures
        const readingsResponse = await TransformerService.getLatestTransformersReadings()
        const readings = readingsResponse?.data || []
        setTransformersReadings(readings)
        
        // Transformer les données API
        const transformed = transformersResponse.data.map(tr => {
          const reading = readings.find(r => r.transformerId === tr.id) || {}
          const load = reading.loadPct || 0
          
          // Déterminer le statut
          let status = 'normal'
          if (load >= 90) status = 'critical'
          else if (load >= 75) status = 'warning'
          
          // Phases depuis l'API ou valeurs par défaut
          const phases = [
            reading.phaseAAmp || 0,
            reading.phaseBAmp || 0,
            reading.phaseCAmp || 0
          ]
          
          return {
            id: tr.id,
            name: tr.name || `TR-${tr.id}`,
            zone: tr.zone || 'Non définie',
            capacity: tr.capacityKva,
            load: load,
            status: status,
            voltage: reading.voltageV || 0,
            meters: tr.metersCount || 0,
            phases: phases,
            transformerId: tr.id
          }
        })
        
        if (transformed.length === 0) {
          throw new Error('Aucun transformateur disponible')
        }
        
        setTransformers(transformed)
        
        // Calculer les positions
        setPositions(calculatePositions(transformed))
        
        // Construire les connexions
        setConnections(buildConnections(transformed))
        
        // 3. Charger les zones
        try {
          const zonesResponse = await NetworkService.getAllZones()
          if (zonesResponse?.data) {
            setZoneData(zonesResponse.data)
          }
        } catch (zonesErr) {
          console.warn('⚠️ Zones non disponibles:', zonesErr)
        }
        
      } catch (err) {
        console.error('❌ Erreur chargement topologie:', err)
        setError(err.message || 'Erreur de chargement des données')
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
    
    // Rafraîchir périodiquement
    const interval = setInterval(refreshData, 30000)
    return () => clearInterval(interval)
  }, [])

  // Rafraîchir les lectures des transformateurs
  const refreshData = async () => {
    try {
      const readingsResponse = await TransformerService.getLatestTransformersReadings()
      if (readingsResponse?.data) {
        setTransformersReadings(readingsResponse.data)
        
        // Mettre à jour les transformateurs avec les nouvelles lectures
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
              ]
            }
          }
          return tr
        }))
      }
    } catch (err) {
      console.warn('⚠️ Erreur rafraîchissement:', err)
    }
  }

  const getPos = (id) => {
    return positions.find(p => p.id === id) || { x: 0, y: 0 }
  }

  const selectedTr = selected ? transformers.find(t => t.id === selected) : null

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-slate-400">Chargement de la topologie réseau...</p>
        </div>
      </div>
    )
  }

  if (error || transformers.length === 0) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 text-center">
        <AlertCircle size={32} className="text-amber-500 mx-auto mb-3" />
        <p className="text-amber-600 dark:text-amber-400 text-sm mb-2">
          {error || 'Aucune donnée disponible'}
        </p>
        <p className="text-slate-400 text-xs">Vérifiez que le serveur est accessible</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Network SVG Diagram */}
        <div className="xl:col-span-2 bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Topologie Réseau BT</h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">Cliquer sur un nœud pour détails</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {[['#ef4444','Critique'], ['#f59e0b','Attention'], ['#10b981','Normal']].map(([c, l]) => (
                <div key={l} className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />
                  <span className="text-slate-400">{l}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-gray-950 overflow-auto">
            <svg 
              viewBox={`0 0 800 ${Math.ceil(transformers.length / 4) * 120 + 100}`} 
              className="w-full h-auto"
              style={{ minHeight: '400px' }}
            >
              {/* Background grid */}
              <defs>
                <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" strokeWidth="0.3" className="text-slate-200 dark:text-gray-800" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* HES node */}
              <g>
                <circle cx="400" cy={Math.ceil(transformers.length / 4) * 120 + 50} r="22" fill="#1e293b" stroke="#10b981" strokeWidth="2" />
                <text x="400" y={Math.ceil(transformers.length / 4) * 120 + 53} textAnchor="middle" fill="#10b981" fontSize="9" fontFamily="monospace" fontWeight="bold">HES</text>
                <text x="400" y={Math.ceil(transformers.length / 4) * 120 + 83} textAnchor="middle" fill="#64748b" fontSize="9">Serveur Central</text>
              </g>

              {/* HES to each TR lines */}
              {transformers.map(tr => {
                const pos = getPos(tr.id)
                return (
                  <line
                    key={`hes-${tr.id}`}
                    x1="400" y1={Math.ceil(transformers.length / 4) * 120 + 50} 
                    x2={pos.x} y2={pos.y}
                    stroke={statusColor[tr.status] || '#64748b'}
                    strokeWidth="1" strokeDasharray="6 4" opacity="0.3"
                  />
                )
              })}

              {/* Connections between TRs */}
              {connections.map(([a, b]) => {
                const pa = getPos(a)
                const pb = getPos(b)
                return (
                  <line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
                    stroke="#334155" strokeWidth="1.5" />
                )
              })}

              {/* Transformer nodes */}
              {transformers.map(tr => {
                const pos = getPos(tr.id)
                const color = statusColor[tr.status]
                const isSelected = selected === tr.id
                
                return (
                  <g key={tr.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(tr.id === selected ? null : tr.id)}>
                    {/* Glow ring for critical */}
                    {tr.status === 'critical' && (
                      <circle cx={pos.x} cy={pos.y} r="26" fill="none" stroke="#ef4444" strokeWidth="1.5" opacity="0.4" className="animate-ping" />
                    )}
                    <circle
                      cx={pos.x} cy={pos.y} r={isSelected ? 22 : 18}
                      fill={isSelected ? color : '#1e293b'}
                      stroke={color}
                      strokeWidth={isSelected ? 3 : 2}
                      className="transition-all duration-200"
                    />
                    <text x={pos.x} y={pos.y + 1} textAnchor="middle" fill={color} fontSize="8" fontFamily="monospace" fontWeight="bold" dominantBaseline="middle">
                      {Math.round(tr.load)}%
                    </text>
                    <text x={pos.x} y={pos.y + 28} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                      {tr.id}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        {/* Info panel */}
        <div className="space-y-3">
          {selectedTr ? (
            <div className={`rounded-xl p-4 border ${statusBg[selectedTr.status]} animate-fade-in`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{selectedTr.name}</h3>
                <span className={`text-xs font-mono px-2 py-0.5 rounded-full`} style={{ color: statusColor[selectedTr.status] }}>
                  {selectedTr.status.toUpperCase()}
                </span>
              </div>
              {[
                ['ID', selectedTr.id],
                ['Zone', selectedTr.zone],
                ['Capacité', selectedTr.capacity ? `${selectedTr.capacity} kVA` : 'N/A'],
                ['Charge', `${Math.round(selectedTr.load)}%`],
                ['Tension', selectedTr.voltage ? `${selectedTr.voltage} V` : 'N/A'],
                ['Compteurs', selectedTr.meters],
                ['Phase A', selectedTr.phases[0] ? `${Math.round(selectedTr.phases[0])} A` : 'N/A'],
                ['Phase B', selectedTr.phases[1] ? `${Math.round(selectedTr.phases[1])} A` : 'N/A'],
                ['Phase C', selectedTr.phases[2] ? `${Math.round(selectedTr.phases[2])} A` : 'N/A'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-200/50 dark:border-gray-800/50 last:border-0">
                  <span className="text-xs text-slate-400">{k}</span>
                  <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-200">{v}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-slate-200 dark:border-gray-800 text-center">
              <div className="w-10 h-10 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-xl">⚡</span>
              </div>
              <p className="text-sm text-slate-400">Cliquez sur un transformateur pour voir ses détails</p>
            </div>
          )}

          {/* Zone Summary */}
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Résumé Zones</h3>
            <div className="space-y-2">
              {zoneData.length > 0 ? zoneData.map(z => (
                <div key={z.name} className="text-xs">
                  <div className="flex justify-between mb-0.5">
                    <span className="text-slate-500 dark:text-slate-400 truncate">{z.name}</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300 ml-2">{Math.round(z.loadPct || 0)}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-gray-800 rounded-full">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ 
                        width: `${z.loadPct || 0}%`, 
                        backgroundColor: (z.loadPct || 0) >= 90 ? '#ef4444' : (z.loadPct || 0) >= 75 ? '#f59e0b' : '#10b981' 
                      }}
                    />
                  </div>
                </div>
              )) : (
                <p className="text-center text-slate-400 py-2 text-xs">Aucune zone disponible</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}