export default function KpiCard({ label, value, unit, icon: Icon, color, trend, sub }) {
  const colorMap = {
    red: 'text-red-500 bg-red-500/10 dark:bg-red-500/20',
    orange: 'text-orange-500 bg-orange-500/10 dark:bg-orange-500/20',
    emerald: 'text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20',
    blue: 'text-blue-500 bg-blue-500/10 dark:bg-blue-500/20',
    violet: 'text-violet-500 bg-violet-500/10 dark:bg-violet-500/20',
    amber: 'text-amber-500 bg-amber-500/10 dark:bg-amber-500/20',
  }
  const cls = colorMap[color] || colorMap.blue

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-slate-200 dark:border-gray-800 hover:shadow-md dark:hover:shadow-gray-900 transition-all duration-200 animate-fade-in">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide leading-tight pr-2">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${cls}`}>
          <Icon size={16} />
        </div>
      </div>
      <div className="flex items-end gap-1.5">
        <span className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 font-mono leading-none">{value}</span>
        {unit && <span className="text-sm text-slate-500 dark:text-slate-400 mb-0.5">{unit}</span>}
      </div>
      {(trend || sub) && (
        <p className={`text-xs mt-2 font-mono ${trend === 'up' ? 'text-red-500' : trend === 'down' ? 'text-emerald-500' : 'text-slate-500 dark:text-slate-400'}`}>
          {trend === 'up' ? '▲' : trend === 'down' ? '▼' : ''} {sub}
        </p>
      )}
    </div>
  )
}
