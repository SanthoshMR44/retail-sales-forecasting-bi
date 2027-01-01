import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BrainCircuit,
  Database,
  LayoutDashboard,
  PieChart,
  TrendingUp,
  X,
} from 'lucide-react';
import { useData } from '../data/DataContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/analytics', label: 'Sales Analytics', icon: BarChart3 },
  { to: '/forecasting', label: 'AI Forecasting', icon: BrainCircuit, badge: 'AI' },
  { to: '/power-bi', label: 'Power BI Dashboard', icon: PieChart, badgeKey: 'pbi' },
  { to: '/dataset', label: 'Dataset Management', icon: Database },
];

export default function Sidebar({ isOpen, onClose }) {
  const { rows, sourceInfo, activePowerBiUrl } = useData();

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <TrendingUp size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="brand-title">RetailPulse BI</div>
            <div className="brand-subtitle">Sales Forecasting &amp; Analytics</div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isPbi = item.badgeKey === 'pbi';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
                {isPbi && (
                  <span className={`nav-badge ${activePowerBiUrl ? 'pbi-live' : ''}`}>
                    {activePowerBiUrl ? 'LIVE' : 'BI'}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-status-card">
            <div className="status-row">
              <span className="status-label">Dataset</span>
              <span className="status-value" title={sourceInfo.fileName}>
                <span className={`status-dot ${rows.length > 0 ? 'green' : 'slate'}`} />
                {rows.length > 0 ? `${rows.length} rows` : 'Empty'}
              </span>
            </div>
            <div className="status-row">
              <span className="status-label">Source</span>
              <span className="status-value" title={sourceInfo.fileName}>
                {sourceInfo.type === 'sample'
                  ? 'Sample CSV'
                  : sourceInfo.type === 'uploaded'
                    ? sourceInfo.fileName
                    : 'Cleared'}
              </span>
            </div>
            <div className="status-row">
              <span className="status-label">Power BI</span>
              <span className="status-value">
                <span className={`status-dot ${activePowerBiUrl ? 'green' : 'amber'}`} />
                {activePowerBiUrl ? 'Connected' : 'Setup Pending'}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
