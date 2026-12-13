import React from 'react';

export default function MetricCard({ title, value, subtitle, icon: Icon, color = 'cyan', badge }) {
  const colorStyles = {
    cyan: {
      border: 'border-cyan-900/50 hover:border-cyan-600/60',
      badge: 'bg-cyan-950 text-cyan-400 border-cyan-800',
      iconBg: 'bg-cyan-950/60 text-cyan-400',
      value: 'text-cyan-300'
    },
    teal: {
      border: 'border-teal-900/50 hover:border-teal-600/60',
      badge: 'bg-teal-950 text-teal-400 border-teal-800',
      iconBg: 'bg-teal-950/60 text-teal-400',
      value: 'text-teal-300'
    },
    emerald: {
      border: 'border-emerald-900/50 hover:border-emerald-600/60',
      badge: 'bg-emerald-950 text-emerald-400 border-emerald-800',
      iconBg: 'bg-emerald-950/60 text-emerald-400',
      value: 'text-emerald-300'
    },
    amber: {
      border: 'border-amber-900/50 hover:border-amber-600/60',
      badge: 'bg-amber-950 text-amber-400 border-amber-800',
      iconBg: 'bg-amber-950/60 text-amber-400',
      value: 'text-amber-300'
    },
    rose: {
      border: 'border-rose-900/50 hover:border-rose-600/60',
      badge: 'bg-rose-950 text-rose-400 border-rose-800',
      iconBg: 'bg-rose-950/60 text-rose-400',
      value: 'text-rose-300'
    }
  }[color] || {
    border: 'border-cyber-border hover:border-slate-600',
    badge: 'bg-cyber-dark text-cyber-light border-cyber-border',
    iconBg: 'bg-cyber-dark text-cyan-400',
    value: 'text-cyber-text'
  };

  return (
    <div className={`bg-cyber-darker border ${colorStyles.border} rounded-xl p-4 transition-all duration-200 shadow-sm hover:shadow-md`}>
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-medium text-cyber-muted uppercase tracking-wider block mb-1">
            {title}
          </span>
          <div className={`text-2xl font-bold font-mono ${colorStyles.value}`}>
            {value}
          </div>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-lg border border-transparent ${colorStyles.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-cyber-muted truncate">{subtitle}</span>
        {badge && (
          <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-medium ${colorStyles.badge}`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
