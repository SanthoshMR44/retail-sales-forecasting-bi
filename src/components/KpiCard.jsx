import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export default function KpiCard({
  label,
  value,
  icon: Icon,
  tone = 'blue',
  subtitle,
  delta,
  deltaLabel,
}) {
  const hasDelta = typeof delta === 'number' && Number.isFinite(delta);
  const deltaClass = !hasDelta ? 'neutral' : delta > 0.05 ? 'up' : delta < -0.05 ? 'down' : 'neutral';

  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <div className={`kpi-icon ${tone}`}>
            <Icon size={18} strokeWidth={2.1} />
          </div>
        )}
      </div>

      <div className="kpi-value tabular-nums">{value}</div>

      <div className="kpi-foot">
        {hasDelta && (
          <span className={`delta-badge ${deltaClass}`}>
            {delta > 0.05 ? (
              <ArrowUpRight size={13} />
            ) : delta < -0.05 ? (
              <ArrowDownRight size={13} />
            ) : (
              <Minus size={13} />
            )}
            {delta > 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
        {(deltaLabel || subtitle) && <span>{deltaLabel || subtitle}</span>}
      </div>
    </div>
  );
}
