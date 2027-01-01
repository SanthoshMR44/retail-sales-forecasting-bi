import { Link, useLocation } from 'react-router-dom';
import { Database, Menu, PieChart } from 'lucide-react';
import { useData } from '../data/DataContext';

const PAGE_META = {
  '/': {
    title: 'Executive Dashboard',
    subtitle: 'Real-time KPIs, revenue trends, and project overview',
  },
  '/analytics': {
    title: 'Sales Analytics',
    subtitle: 'Daily, monthly, yearly, category, product, and regional analysis',
  },
  '/forecasting': {
    title: 'AI Sales Forecasting',
    subtitle: 'Explainable time-series predictions & generated business insights',
  },
  '/power-bi': {
    title: 'Power BI Dashboard',
    subtitle: 'Interactive Microsoft Power BI business intelligence integration',
  },
  '/dataset': {
    title: 'Dataset Management',
    subtitle: 'Upload CSV data, inspect validation results, and explore records',
  },
};

export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const { rows, sourceInfo, activePowerBiUrl } = useData();
  const meta = PAGE_META[pathname] || PAGE_META['/'];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <Link to="/dataset" className="dataset-pill" title="Manage active dataset">
          <Database size={14} />
          <span>
            {rows.length > 0
              ? `${sourceInfo.type === 'sample' ? 'Sample' : 'Custom'} · ${rows.length} orders`
              : 'No dataset loaded'}
          </span>
        </Link>
        <Link
          to="/power-bi"
          className={`btn btn-sm ${activePowerBiUrl ? 'btn-navy' : 'btn-primary'}`}
        >
          <PieChart size={14} />
          <span>{activePowerBiUrl ? 'Open Power BI' : 'Connect Power BI'}</span>
        </Link>
      </div>
    </header>
  );
}
