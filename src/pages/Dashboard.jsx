import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  DollarSign,
  Package,
  PieChart,
  ReceiptText,
  ShoppingCart,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../data/DataContext';
import KpiCard from '../components/KpiCard';
import ChartCard from '../components/ChartCard';
import EmptyState from '../components/EmptyState';
import {
  CHART_COLORS,
  aggregateByCategory,
  aggregateByMonth,
  aggregateByProduct,
  computeKpis,
} from '../utils/dataUtils';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatShortDate,
} from '../utils/formatUtils';

const PROJECT_OBJECTIVES = [
  {
    num: 'Objective 1',
    title: 'Retail Sales Data Management',
    desc: 'Collect, organize, and analyze retail sales data using sample datasets containing product details, sales quantities, revenue, dates, and categories.',
    to: '/dataset',
    linkText: 'Manage Dataset',
  },
  {
    num: 'Objective 2',
    title: 'AI-Based Sales Forecasting',
    desc: 'Implement a simple AI-based forecasting mechanism using historical sales data to predict upcoming sales trends and future revenue.',
    to: '/forecasting',
    linkText: 'Open Forecast',
  },
  {
    num: 'Objective 3',
    title: 'Power BI-Based Business Intelligence',
    desc: 'Integrate Microsoft Power BI dashboards for interactive visualization of sales performance, revenue trends, product performance, and business insights.',
    to: '/power-bi',
    linkText: 'View Power BI',
  },
  {
    num: 'Objective 4',
    title: 'Interactive Analytics and Decision Support',
    desc: 'Develop a user-friendly web application that displays graphical reports, sales predictions, and meaningful business insights to support better business decisions.',
    to: '/analytics',
    linkText: 'Explore Analytics',
  },
];

function DarkTooltip({ active, payload, label, formatter }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="chart-tooltip">
      {label && <div className="chart-tooltip-title">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="chart-tooltip-row">
          <span className="chart-tooltip-key">
            <span
              className="tooltip-swatch"
              style={{ backgroundColor: entry.color || entry.payload?.fill || '#3b82f6' }}
            />
            {entry.name}
          </span>
          <strong className="tabular-nums">
            {formatter ? formatter(entry.value, entry.name) : entry.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { rows, loading, loadError } = useData();

  const kpis = useMemo(() => computeKpis(rows), [rows]);
  const monthly = useMemo(() => aggregateByMonth(rows), [rows]);
  const growthSeries = useMemo(
    () => monthly.slice(1).filter((month) => month.growthPct !== null),
    [monthly]
  );
  const categories = useMemo(() => aggregateByCategory(rows), [rows]);
  const topProducts = useMemo(() => aggregateByProduct(rows).slice(0, 7), [rows]);
  const recentOrders = useMemo(
    () =>
      [...rows]
        .sort((a, b) => b.Order_Date.localeCompare(a.Order_Date) || b.Order_ID.localeCompare(a.Order_ID))
        .slice(0, 10),
    [rows]
  );

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
        <p className="card-subtitle">Loading retail sales dataset...</p>
      </div>
    );
  }

  if (loadError) {
    return <EmptyState title="Unable to Load Sample Dataset" description={loadError} />;
  }

  if (rows.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="section-stack">
      {/* Compact Hero */}
      <section className="page-hero">
        <div>
          <span className="hero-eyebrow">
            <PieChart size={13} /> Retail Sales Intelligence Overview
          </span>
          <h2 className="page-hero-title">
            AI-Powered Retail Sales Forecasting &amp; Business Intelligence
          </h2>
          <p className="page-hero-desc">
            Tracking {formatNumber(kpis.totalOrders)} retail orders from{' '}
            {formatShortDate(kpis.dateRange.start)} to {formatShortDate(kpis.dateRange.end)}, with
            transparent forecasting and Microsoft Power BI integration.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/forecasting" className="btn btn-purple">
            <BrainCircuit size={15} />
            Run AI Forecast
          </Link>
          <Link to="/power-bi" className="btn btn-hero-glass">
            <PieChart size={15} />
            Power BI Report
          </Link>
        </div>
      </section>

      {/* 4 Major KPI Cards */}
      <section className="kpi-grid" aria-label="Key Performance Indicators">
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          icon={DollarSign}
          tone="blue"
          delta={kpis.revenueGrowthPct}
          deltaLabel={
            kpis.previousMonthLabel
              ? `${kpis.latestMonthLabel} vs ${kpis.previousMonthLabel}`
              : 'All loaded orders'
          }
        />
        <KpiCard
          label="Total Orders"
          value={formatNumber(kpis.totalOrders)}
          icon={ShoppingCart}
          tone="navy"
          delta={kpis.orderGrowthPct}
          deltaLabel={
            kpis.previousMonthLabel
              ? `${kpis.latestMonthLabel} vs ${kpis.previousMonthLabel}`
              : 'Unique order IDs'
          }
        />
        <KpiCard
          label="Total Products"
          value={formatNumber(kpis.totalProducts)}
          icon={Package}
          tone="purple"
          subtitle={`${formatNumber(kpis.totalUnits)} total units sold`}
        />
        <KpiCard
          label="Average Order Value"
          value={formatCurrency(kpis.averageOrderValue)}
          icon={ReceiptText}
          tone="emerald"
          subtitle={`Across ${categories.length} product categories`}
        />
      </section>

      {/* Monthly Sales Revenue + Sales Growth */}
      <div className="chart-grid-wide-left">
        <ChartCard
          title="Monthly Sales Revenue"
          subtitle="Total revenue aggregated per month across the loaded dataset"
          action={
            <Link to="/analytics" className="btn btn-secondary btn-sm">
              Full Analytics
            </Link>
          }
        >
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11.5, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11.5, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip content={<DarkTooltip formatter={(v) => formatCurrency(v)} />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#revAreaFill)"
                  activeDot={{ r: 5, fill: '#1d4ed8', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Sales Growth (MoM %)"
          subtitle="Month-over-month percentage change in retail revenue"
        >
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={growthSeries.slice(-12)}
                margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <ReferenceLine y={0} stroke="#64748b" strokeWidth={1} />
                <Tooltip content={<DarkTooltip formatter={(v) => `${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(1)}%`} />} />
                <Bar dataKey="growthPct" name="MoM Growth" radius={[4, 4, 0, 0]}>
                  {growthSeries.slice(-12).map((entry) => (
                    <Cell
                      key={entry.month}
                      fill={entry.growthPct >= 0 ? '#10b981' : '#e11d48'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Category Distribution + Top-Selling Products */}
      <div className="chart-grid-2">
        <ChartCard
          title="Category-Wise Sales Distribution"
          subtitle="Share of total revenue contributed by each product category"
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12, alignItems: 'center' }} className="pie-split">
            <div style={{ width: '100%', height: 250, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={categories}
                    dataKey="revenue"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {categories.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <DarkTooltip
                        formatter={(v) => formatCurrency(v)}
                      />
                    }
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="category-legend">
              {categories.map((c, idx) => (
                <div key={c.category} className="legend-item">
                  <span className="legend-left">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span style={{ fontWeight: 500, color: '#0f172a' }}>{c.category}</span>
                  </span>
                  <span className="tabular-nums" style={{ fontWeight: 700, color: '#334155' }}>
                    {c.share.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Top-Selling Products"
          subtitle="Highest revenue-generating products across all orders"
        >
          <div className="chart-wrap short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducts}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={138}
                  tick={{ fontSize: 11.5, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={
                    <DarkTooltip
                      formatter={(v) => formatCurrency(v)}
                    />
                  }
                />
                <Bar dataKey="revenue" name="Revenue" radius={[0, 5, 5, 0]} barSize={20}>
                  {topProducts.map((entry, idx) => (
                    <Cell
                      key={entry.product}
                      fill={idx === 0 ? '#1e3a8a' : idx < 3 ? '#2563eb' : '#7c3aed'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Recent Sales Transactions */}
      <ChartCard
        title="Recent Sales Transactions"
        subtitle="Latest 10 orders sorted by transaction date"
        action={
          <Link to="/dataset" className="btn btn-secondary btn-sm">
            View All Orders
          </Link>
        }
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Product</th>
                <th>Category</th>
                <th>Region</th>
                <th className="num">Qty</th>
                <th className="num">Unit Price</th>
                <th className="num">Total Sales</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order, index) => (
                <tr key={`${order.Order_ID}-${order.Order_Date}-${index}`}>
                  <td>
                    <span className="mono-id">{order.Order_ID}</span>
                  </td>
                  <td>{formatShortDate(order.Order_Date)}</td>
                  <td style={{ fontWeight: 500 }}>{order.Product_Name}</td>
                  <td>
                    <span className="badge badge-blue">{order.Category}</span>
                  </td>
                  <td>{order.Region}</td>
                  <td className="num tabular-nums">{order.Quantity}</td>
                  <td className="num tabular-nums">{formatCurrency(order.Unit_Price)}</td>
                  <td className="num tabular-nums" style={{ fontWeight: 700 }}>
                    {formatCurrency(order.Total_Sales)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Four Project Objectives */}
      <ChartCard
        title="Project Objectives"
        subtitle="Core objectives implemented across this retail sales forecasting and BI system"
      >
        <div className="objectives-grid">
          {PROJECT_OBJECTIVES.map((obj) => (
            <div key={obj.num} className="objective-card">
              <span className="objective-num">{obj.num}</span>
              <h3 className="objective-title">{obj.title}</h3>
              <p className="objective-desc">{obj.desc}</p>
              <Link to={obj.to} className="objective-link">
                {obj.linkText} <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
