import { useEffect, useRef, useState } from 'react'
import { MapPin, Maximize2, X } from 'lucide-react'
import TransformerService from '../api/transformers'
import NetworkService from '../api/network'
import AlertService from '../api/alerts'  // ← IMPORT AJOUTÉ
import { Loader2 } from 'lucide-react'

const statusColor = { critical: '#ef4444', warning: '#f59e0b', normal: '#10b981' }
const statusLabel = { critical: 'Critique', warning: 'Attention', normal: 'Normal' }

const statusBadge = {
  critical: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30',
  warning: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30',
  normal: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30',
}

function LeafletMap({ postes, selected, onSelect }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const markersRef = useRef({})

  useEffect(() => {
    if (mapInstance.current) return

    // Load Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
      document.head.appendChild(link)
    }

    // Load Leaflet JS
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
    script.onload = () => initMap()
    document.head.appendChild(script)

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [postes])

  const initMap = () => {
    if (!mapRef.current || mapInstance.current) return

    const L = window.L
    const map = L.map(mapRef.current, {
      center: [6.5, -5.5],
      zoom: 7,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    mapInstance.current = map

    // Add markers seulement si des postes existent
    if (postes.length > 0) {
      postes.forEach(poste => {
        const color = statusColor[poste.status]

        const icon = L.divIcon({
          html: `
            <div style="
              width: 36px; height: 36px;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              background: ${color};
              border: 3px solid white;
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              display: flex; align-items: center; justify-content: center;
            ">
              <div style="
                transform: rotate(45deg);
                color: white;
                font-size: 13px;
                font-weight: bold;
                line-height: 1;
              ">⚡</div>
            </div>
            ${poste.status !== 'normal' ? `<div style="
              position: absolute; top: -4px; right: -4px;
              width: 10px; height: 10px;
              border-radius: 50%;
              background: ${color};
              animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
            "></div>` : ''}
          `,
          className: '',
          iconSize: [36, 36],
          iconAnchor: [18, 36],
          popupAnchor: [0, -36],
        })

        // Utiliser latitude et longitude
        const marker = L.marker([poste.latitude, poste.longitude], { icon })

        // Tooltip avec informations sur les alertes
        const alertInfo = poste.alerts && poste.alerts.length > 0 
          ? `<br/><span style="color:${poste.status === 'critical' ? '#ef4444' : '#f59e0b'};font-weight:bold">
              ⚠️ ${poste.alerts.length} alerte(s) - ${poste.alerts.map(a => a.alertType.toUpperCase()).join(', ')}
             </span>`
          : '<br/><span style="color:#10b981">✓ Normal</span>'

        marker.bindTooltip(`
          <div style="font-family: monospace; font-size: 12px; padding: 4px; max-width: 200px;">
            <strong style="font-size:13px">${poste.name}</strong><br/>
            Charge: <span style="color:${color};font-weight:bold">${poste.load}%</span>
            ${alertInfo}
          </div>
        `, { permanent: false, direction: 'top' })

        marker.on('click', () => onSelect(poste))
        marker.addTo(map)
        markersRef.current[poste.id] = marker
      })
    }
  }

  // Pan to selected
  useEffect(() => {
    if (selected && mapInstance.current && window.L) {
      mapInstance.current.setView([selected.latitude, selected.longitude], 12, { animate: true })
    }
  }, [selected])

  return (
    <div
      ref={mapRef}
      className="w-full h-full rounded-b-xl"
      style={{ minHeight: '380px' }}
    />
  )
}

export default function MapPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [posteSources, setPosteSources] = useState([])
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('all')
  const [fullscreen, setFullscreen] = useState(false)
  const [transformersReadings, setTransformersReadings] = useState([])

  // Charger les données depuis l'API
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        // 1. Charger tous les transformateurs
        const transformersResponse = await TransformerService.getAllTransformers()
        
        if (!transformersResponse?.data || transformersResponse.data.length === 0) {
          throw new Error('Aucun transformateur trouvé dans la base de données')
        }
        
        // 2. Charger les dernières lectures pour avoir les charges
        const readingsResponse = await TransformerService.getLatestTransformersReadings()
        setTransformersReadings(readingsResponse?.data || [])
        
        // 3. Charger les alertes non acquittées
        const alertsResponse = await AlertService.getUnacknowledgedAlerts()
        const alerts = alertsResponse?.data || []
        
        // Créer une Map des alertes par transformateur
        const alertsByTransformer = new Map()
        alerts.forEach(alert => {
          if (alert.transformerId) {
            if (!alertsByTransformer.has(alert.transformerId)) {
              alertsByTransformer.set(alert.transformerId, [])
            }
            alertsByTransformer.get(alert.transformerId).push(alert)
          }
        })
        
        // Transformer les données API en format poste source
        const transformed = transformersResponse.data.map((tr) => {
          // Trouver la lecture correspondante
          const reading = readingsResponse?.data?.find(r => r.transformerId === tr.id) || {}
          
          // Récupérer les alertes pour ce transformateur
          const transformerAlerts = alertsByTransformer.get(tr.id) || []
          
          // Déterminer le statut : PRIORITÉ AUX ALERTES !
          let status = 'normal'
          
          // Vérifier d'abord les alertes
          const hasCriticalAlert = transformerAlerts.some(a => a.alertType === 'critical')
          const hasWarningAlert = transformerAlerts.some(a => a.alertType === 'warning')
          
          if (hasCriticalAlert) {
            status = 'critical'  // Rouge - priorité absolue
          } else if (hasWarningAlert) {
            status = 'warning'   // Orange
          } else {
            // Sinon, basé sur la charge
            const load = reading.loadPct || 0
            if (load >= 90) status = 'critical'
            else if (load >= 75) status = 'warning'
          }
          
          return {
            id: tr.id,
            name: tr.name || `Poste Source ${tr.zone || 'Inconnu'}`,
            zone: tr.zone || 'Inconnue',
            latitude: tr.latitude,
            longitude: tr.longitude,
            capacity: tr.capacityKva || 0,
            load: reading.loadPct || 0,
            status: status,
            transformers: tr.metersCount || 0,
            meters: (tr.metersCount || 0) * 250, // Estimation
            voltage: tr.voltageHv ? `${tr.voltageHv}/${tr.voltageLv || '15kV'}` : 'N/A',
            alerts: transformerAlerts  // ← Garder les alertes pour l'affichage
          }
        })
        
        setPosteSources(transformed)
        
        if (transformed.length === 0) {
          setError('Aucun poste source disponible')
        }
        
      } catch (err) {
        console.error('❌ Erreur chargement postes sources:', err)
        setError(err.message || 'Erreur de chargement des données')
        setPosteSources([])
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
    
    // Rafraîchir périodiquement
    const interval = setInterval(refreshData, 30000) // ← 30 secondes
    
    return () => clearInterval(interval)
  }, [])

  // Fonction pour rafraîchir les données
  const refreshData = async () => {
    try {
      // Rafraîchir les lectures
      const readingsResponse = await TransformerService.getLatestTransformersReadings()
      
      // Rafraîchir les alertes
      const alertsResponse = await AlertService.getUnacknowledgedAlerts()
      const alerts = alertsResponse?.data || []
      
      // Créer une Map des alertes
      const alertsByTransformer = new Map()
      alerts.forEach(alert => {
        if (alert.transformerId) {
          if (!alertsByTransformer.has(alert.transformerId)) {
            alertsByTransformer.set(alert.transformerId, [])
          }
          alertsByTransformer.get(alert.transformerId).push(alert)
        }
      })
      
      if (readingsResponse?.data) {
        setTransformersReadings(readingsResponse.data)
        
        // Mettre à jour les postes
        setPosteSources(prev => prev.map(poste => {
          const reading = readingsResponse.data.find(r => r.transformerId === poste.id)
          const transformerAlerts = alertsByTransformer.get(poste.id) || []
          
          // Déterminer le nouveau statut
          let status = 'normal'
          const hasCriticalAlert = transformerAlerts.some(a => a.alertType === 'critical')
          const hasWarningAlert = transformerAlerts.some(a => a.alertType === 'warning')
          
          if (hasCriticalAlert) {
            status = 'critical'
          } else if (hasWarningAlert) {
            status = 'warning'
          } else if (reading) {
            const load = reading.loadPct || 0
            if (load >= 90) status = 'critical'
            else if (load >= 75) status = 'warning'
          }
          
          return {
            ...poste,
            load: reading?.loadPct || poste.load,
            status: status,
            alerts: transformerAlerts
          }
        }))
      }
    } catch (err) {
      console.warn('⚠️ Erreur rafraîchissement:', err)
    }
  }

  // Filtrer les postes par statut
  const filtered = filter === 'all' 
    ? posteSources 
    : posteSources.filter(p => p.status === filter)

  const counts = {
    total: posteSources.length,
    critical: posteSources.filter(p => p.status === 'critical').length,
    warning: posteSources.filter(p => p.status === 'warning').length,
    normal: posteSources.filter(p => p.status === 'normal').length,
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-slate-400">Chargement de la carte des postes sources...</p>
        </div>
      </div>
    )
  }

  if (error || posteSources.length === 0) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 text-center">
        <MapPin size={32} className="text-amber-500 mx-auto mb-3" />
        <p className="text-amber-600 dark:text-amber-400 text-sm mb-2">Aucune donnée disponible</p>
        <p className="text-slate-400 text-xs">{error || 'Aucun poste source trouvé dans la base de données'}</p>
      </div>
    )
  }

  return (
    <>
    {/* Fullscreen Map Overlay */}
    {fullscreen && (
      <div className="fixed inset-0 z-50 bg-white dark:bg-gray-950 flex flex-col animate-fade-in">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-2">
            <MapPin size={15} className="text-emerald-500" />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Carte Géographique — Postes Sources CIE</span>
            <span className="text-xs text-slate-400 font-mono">Côte d'Ivoire · OpenStreetMap</span>
          </div>
          <div className="flex items-center gap-3">
            {[['#ef4444','Critique'],['#f59e0b','Attention'],['#10b981','Normal']].map(([c,l]) => (
              <div key={l} className="hidden sm:flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ background: c }} />
                <span className="text-xs text-slate-400">{l}</span>
              </div>
            ))}
            <button
              onClick={() => setFullscreen(false)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-500/10 text-slate-500 dark:text-slate-400 hover:text-red-500 rounded-lg text-xs font-medium transition-colors"
            >
              <X size={14} />
              Fermer
            </button>
          </div>
        </div>
        <div className="flex-1">
          <LeafletMap postes={posteSources} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    )}
    
    <div className="space-y-4 animate-fade-in">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Postes Sources', val: counts.total, color: 'text-slate-700 dark:text-slate-200', bg: 'bg-slate-100 dark:bg-gray-800' },
          { label: 'Critiques', val: counts.critical, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-500/10' },
          { label: 'Attention', val: counts.warning, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10' },
          { label: 'Normaux', val: counts.normal, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
        ].map(k => (
          <div key={k.label} className={`${k.bg} rounded-xl p-3 border border-slate-200 dark:border-gray-800 text-center`}>
            <p className={`text-2xl font-bold font-mono ${k.color}`}>{k.val}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Map */}
        <div className="xl:col-span-2 bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <MapPin size={15} className="text-emerald-500" />
                Carte Géographique — Postes Sources CIE
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">Côte d'Ivoire · OpenStreetMap</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 text-xs">
                {[['#ef4444','Critique'],['#f59e0b','Attention'],['#10b981','Normal']].map(([c,l]) => (
                  <div key={l} className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ background: c }} />
                    <span className="text-slate-400 dark:text-slate-500">{l}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setFullscreen(true)}
                title="Plein écran"
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-medium transition-colors border border-emerald-200 dark:border-emerald-500/30"
              >
                <Maximize2 size={13} />
                <span className="hidden sm:inline">Plein écran</span>
              </button>
            </div>
          </div>
          <LeafletMap postes={posteSources} selected={selected} onSelect={setSelected} />
        </div>

        {/* Side Panel */}
        <div className="space-y-3 flex flex-col">
          {/* Filter */}
          <div className="bg-white dark:bg-gray-900 rounded-xl p-3 border border-slate-200 dark:border-gray-800 flex flex-wrap gap-2">
            {[['all','Tous'],['critical','Critiques'],['warning','Attention'],['normal','Normaux']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                  filter === val
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Selected Poste Detail */}
          {selected ? (
            <div className={`rounded-xl p-4 border animate-fade-in ${statusBadge[selected.status]}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs font-mono text-slate-400 dark:text-slate-500">{selected.id}</p>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">{selected.name}</h3>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusBadge[selected.status]}`}>
                  {statusLabel[selected.status]}
                </span>
              </div>
              
              {/* Informations générales */}
              <div className="space-y-2 mb-3">
                {[
                  ['Zone', selected.zone],
                  ['Tension', selected.voltage],
                  ['Capacité', selected.capacity ? `${selected.capacity} kVA` : 'N/A'],
                  ['Charge', `${selected.load}%`],
                  ['Transformateurs', selected.transformers],
                  ['Compteurs', selected.meters ? selected.meters.toLocaleString() : 'N/A'],
                  ['Latitude', selected.latitude?.toFixed(4)],
                  ['Longitude', selected.longitude?.toFixed(4)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-slate-200/60 dark:border-gray-800 pb-1 last:border-0">
                    <span className="text-xs text-slate-400">{k}</span>
                    <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">{v}</span>
                  </div>
                ))}
              </div>

              {/* Alertes du poste */}
              {selected.alerts && selected.alerts.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-gray-700">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    Alertes actives ({selected.alerts.length})
                  </h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selected.alerts.map(alert => (
                      <div 
                        key={alert.id} 
                        className={`p-2 rounded-lg text-xs ${
                          alert.alertType === 'critical' 
                            ? 'bg-red-500/10 border border-red-500/30' 
                            : 'bg-amber-500/10 border border-amber-500/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            alert.alertType === 'critical' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'
                          }`} />
                          <span className="font-medium text-slate-700 dark:text-slate-300 uppercase text-[10px]">
                            {alert.alertType}
                          </span>
                          <span className="text-slate-400 text-[9px] ml-auto">
                            {new Date(alert.createdAt).toLocaleTimeString('fr-FR')}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 mt-1 text-[11px]">
                          {alert.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Load bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Charge</span>
                  <span className="font-mono font-bold" style={{ color: statusColor[selected.status] }}>{selected.load}%</span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-gray-700 rounded-full">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${selected.load}%`, backgroundColor: statusColor[selected.status] }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 text-center flex-1 flex flex-col items-center justify-center">
              <MapPin size={28} className="text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-xs text-slate-400">Cliquez sur un marqueur de la carte pour voir les détails</p>
            </div>
          )}

          {/* Postes List */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 flex-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-3 pt-3 pb-2 uppercase tracking-wide">
              Postes ({filtered.length})
            </p>
            <div className="overflow-y-auto max-h-56 divide-y divide-slate-100 dark:divide-gray-800">
              {filtered.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors ${selected?.id === p.id ? 'bg-emerald-50 dark:bg-emerald-500/10' : ''}`}
                >
                  <div className="relative">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: statusColor[p.status] }} />
                    {p.alerts && p.alerts.length > 0 && p.status === 'critical' && (
                      <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate flex items-center gap-1">
                      {p.name}
                      {p.alerts && p.alerts.length > 0 && (
                        <span className="text-[9px] px-1 py-0.5 bg-red-500/10 text-red-500 rounded">
                          {p.alerts.length}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400 font-mono">{p.zone}</p>
                  </div>
                  <span className="text-xs font-mono font-bold flex-shrink-0" style={{ color: statusColor[p.status] }}>{p.load}%</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}