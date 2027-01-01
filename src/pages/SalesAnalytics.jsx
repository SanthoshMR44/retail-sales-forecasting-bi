import { useMemo, useState } from 'react';
import {
  Boxes,
  DollarSign,
  Filter,
  MapPin,
  RotateCcw,
  ShoppingCart,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../data/DataContext';
import ChartCard from '../components/ChartCard';
import KpiCard from '../components/KpiCard';
import EmptyState from '../components/EmptyState';
import {
  CHART_COLORS,
  aggregateByCategory,
  aggregateByDay,
  aggregateByMonth,
  aggregateByProduct,
  aggregateByRegion,
  aggregateByYear,
  getUniqueValues,
} from '../utils/dataUtils';
import {
  addDaysIso,
  formatCompactCurrency,
  formatCurrency,
  formatDayLabel,
  formatNumber,
} from '../utils/formatUtils';

function AnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="chart-tooltip">
      {label && <div className="chart-tooltip-title">{label}</div>}
      {payload.map((entry, idx) => {
        const isCurrency = /revenue|sales|value|cumulative/i.test(entry.name || '');
        return (
          <div key={idx} className="chart-tooltip-row">
            <span className="chart-tooltip-key">
              <span
                className="tooltip-swatch"
                style={{ backgroundColor: entry.color || entry.payload?.fill || '#2563eb' }}
              />
              {entry.name}
            </span>
            <strong className="tabular-nums">
              {isCurrency ? formatCurrency(entry.value) : formatNumber(entry.value)}
            </strong>
          </div>
        );
      })}
    </div>
  );
}

export default function SalesAnalytics() {
  const { rows, loading } = useData();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('All');
  const [region, setRegion] = useState('All');
  const [granularity, setGranularity] = useState('monthly'); // 'daily' | 'monthly' | 'yearly'
  const [productSort, setProductSort] = useState('revenue'); // 'revenue' | 'quantity' | 'orders'

  const categoriesList = useMemo(() => getUniqueValues(rows, 'Category'), [rows]);
  const regionsList = useMemo(() => getUniqueValues(rows, 'Region'), [rows]);
  const yearsList = useMemo(
    () => Array.from(new Set(rows.map((r) => r.Order_Date.slice(0, 4)))).sort(),
    [rows]
  );

  const dateBounds = useMemo(() => {
    if (rows.length === 0) return { min: '', max: '' };
    const dates = rows.map((r) => r.Order_Date).sort();
    return { min: dates[0], max: dates[dates.length - 1] };
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (startDate && r.Order_Date < startDate) return false;
      if (endDate && r.Order_Date > endDate) return false;
      if (category !== 'All' && r.Category !== category) return false;
      if (region !== 'All' && r.Region !== region) return false;
      return true;
    });
  }, [rows, startDate, endDate, category, region]);

  const daily = useMemo(
    () =>
      aggregateByDay(filteredRows).map((d) => ({
        ...d,
        label: formatDayLabel(d.date),
      })),
    [filteredRows]
  );
  const monthly = useMemo(() => aggregateByMonth(filteredRows), [filteredRows]);
  const yearly = useMemo(() => aggregateByYear(filteredRows), [filteredRows]);
  const byCategory = useMemo(() => aggregateByCategory(filteredRows), [filteredRows]);
  const byRegion = useMemo(() => aggregateByRegion(filteredRows), [filteredRows]);
  const byProduct = useMemo(() => {
    const list = aggregateByProduct(filteredRows);
    return [...list].sort((a, b) => b[productSort] - a[productSort]);
  }, [filteredRows, productSort]);

  const totals = useMemo(() => {
    const revenue = filteredRows.reduce((s, r) => s + r.Total_Sales, 0);
    const units = filteredRows.reduce((s, r) => s + r.Quantity, 0);
    const orders = new Set(filteredRows.map((r) => r.Order_ID)).size;
    return {
      revenue,
      units,
      orders,
      aov: orders > 0 ? revenue / orders : 0,
    };
  }, [filteredRows]);

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setCategory('All');
    setRegion('All');
  };

  const applyLastDays = (days) => {
    if (!dateBounds.max) return;
    setStartDate(addDaysIso(dateBounds.max, -(days - 1)));
    setEndDate(dateBounds.max);
    setGranularity('daily');
  };

  const applyYear = (year) => {
    setStartDate(`${year}-01-01`);
    setEndDate(`${year}-12-31`);
    setGranularity('monthly');
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
        <p className="card-subtitle">Preparing sales analytics...</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="section-stack">
      {/* Interactive Filters */}
      <section className="card card-padded">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Filter size={16} /> Interactive Analytics Filters
            </h2>
            <p className="card-subtitle">
              Slice daily, monthly, yearly, category, product, and regional reports in real time
            </p>
          </div>
          <span className="badge badge-blue">
            {filteredRows.length} of {rows.length} orders shown
          </span>
        </div>

        <div className="filter-bar">
          <div className="field-group">
            <label className="field-label" htmlFor="filter-start">From Date</label>
            <input
              id="filter-start"
              type="date"
              className="input-control"
              value={startDate}
              min={dateBounds.min}
              max={endDate || dateBounds.max}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="filter-end">To Date</label>
            <input
              id="filter-end"
              type="date"
              className="input-control"
              value={endDate}
              min={startDate || dateBounds.min}
              max={dateBounds.max}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="filter-region">Region</label>
            <select
              id="filter-region"
              className="select-control"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              <option value="All">All Regions</option>
              {regionsList.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn-secondary" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="preset-chips">
          <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>Quick Range:</span>
          <button type="button" className="chip-btn" onClick={resetFilters}>
            All Time
          </button>
          {yearsList.map((y) => (
            <button key={y} type="button" className="chip-btn" onClick={() => applyYear(y)}>
              {y}
            </button>
          ))}
          <button type="button" className="chip-btn" onClick={() => applyLastDays(90)}>
            Last 90 Days
          </button>
          <button type="button" className="chip-btn" onClick={() => applyLastDays(30)}>
            Last 30 Days
          </button>
        </div>
      </section>

      {/* Filtered Summary KPIs */}
      <section className="kpi-grid">
        <KpiCard
          label="Filtered Revenue"
          value={formatCurrency(totals.revenue)}
          icon={DollarSign}
          tone="blue"
          subtitle="Total sales in selection"
        />
        <KpiCard
          label="Filtered Orders"
          value={formatNumber(totals.orders)}
          icon={ShoppingCart}
          tone="navy"
          subtitle={`Avg order: ${formatCurrency(totals.aov)}`}
        />
        <KpiCard
          label="Units Sold"
          value={formatNumber(totals.units)}
          icon={Boxes}
          tone="purple"
          subtitle={`Across ${byProduct.length} product(s)`}
        />
        <KpiCard
          label="Top Region"
          value={byRegion[0]?.region || '—'}
          icon={MapPin}
          tone="emerald"
          subtitle={byRegion[0] ? `${formatCurrency(byRegion[0].revenue)} (${byRegion[0].share.toFixed(1)}%)` : 'No matching orders'}
        />
      </section>

      {filteredRows.length === 0 ? (
        <div className="empty-state">
          <h3 className="card-title">No Orders Match Current Filters</h3>
          <p className="card-subtitle">Try widening the date range or resetting category/region filters.</p>
          <button type="button" className="btn btn-primary" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Time Granularity Explorer (Daily / Monthly / Yearly) */}
          <ChartCard
            title={
              granularity === 'daily'
                ? 'Daily Sales Analysis'
                : granularity === 'monthly'
                  ? 'Monthly Sales Analysis'
                  : 'Yearly Sales Analysis'
            }
            subtitle={
              granularity === 'daily'
                ? 'Revenue per active transaction date'
                : granularity === 'monthly'
                  ? 'Monthly revenue bars paired with order volume line'
                  : 'Annual revenue totals grouped by calendar year'
            }
            action={
              <div className="segmented-control" role="tablist" aria-label="Time granularity">
                {[
                  { id: 'daily', label: 'Daily' },
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'yearly', label: 'Yearly' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={granularity === opt.id}
                    className={`seg-btn ${granularity === opt.id ? 'active' : ''}`}
                    onClick={() => setGranularity(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          >
            <div className="chart-wrap tall">
              {granularity === 'daily' && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={daily} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={28}
                    />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11.5, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Daily Revenue"
                      stroke="#2563eb"
                      strokeWidth={2.2}
                      dot={daily.length <= 40 ? { r: 3, fill: '#2563eb' } : false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {granularity === 'monthly' && (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthly} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11.5, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11.5, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11.5, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      yAxisId="left"
                      dataKey="revenue"
                      name="Monthly Revenue"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="orders"
                      name="Order Count"
                      stroke="#7c3aed"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}

              {granularity === 'yearly' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={yearly} margin={{ top: 10, right: 20, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="year"
                      tick={{ fontSize: 12.5, fontWeight: 600, fill: '#334155' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11.5, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="revenue" name="Yearly Revenue" fill="#1e3a8a" radius={[6, 6, 0, 0]} barSize={72} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </ChartCard>

          {/* Cumulative Revenue Trend + Yearly Quick Card */}
          <div className="chart-grid-2">
            <ChartCard
              title="Cumulative Revenue Trend"
              subtitle="Running total of retail revenue over filtered months"
            >
              <div className="chart-wrap short">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                    <defs>
                      <linearGradient id="cumFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={22}
                    />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="cumulativeRevenue"
                      name="Cumulative Revenue"
                      stroke="#7c3aed"
                      strokeWidth={2.4}
                      fill="url(#cumFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Category-Wise Revenue Comparison"
              subtitle="Total revenue earned by each retail category"
            >
              <div className="chart-wrap short">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 11, fill: '#334155' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Bar dataKey="revenue" name="Category Revenue" radius={[5, 5, 0, 0]} barSize={40}>
                      {byCategory.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Quantity Analysis by Category + Regional Performance */}
          <div className="chart-grid-2">
            <ChartCard
              title="Sales Quantity Analysis"
              subtitle="Total units sold per product category"
            >
              <div className="chart-wrap short">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 11, fill: '#334155' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Bar dataKey="quantity" name="Units Sold" fill="#0ea5e9" radius={[5, 5, 0, 0]} barSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Regional Sales Performance"
              subtitle="Revenue breakdown across sales regions"
            >
              <div className="chart-wrap short">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byRegion} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="region"
                      tick={{ fontSize: 11.5, fill: '#334155' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<AnalyticsTooltip />} />
                    <Bar dataKey="revenue" name="Regional Revenue" radius={[5, 5, 0, 0]} barSize={44}>
                      {byRegion.map((entry, idx) => (
                        <Cell key={entry.region} fill={idx === 0 ? '#1e3a8a' : '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Product-Wise Sales Performance Table */}
          <ChartCard
            title="Product-Wise Sales Performance"
            subtitle="Compare revenue, units sold, order count, and share across products"
            action={
              <div className="segmented-control">
                {[
                  { id: 'revenue', label: 'By Revenue' },
                  { id: 'quantity', label: 'By Quantity' },
                  { id: 'orders', label: 'By Orders' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`seg-btn ${productSort === opt.id ? 'active' : ''}`}
                    onClick={() => setProductSort(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          >
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th className="num">Orders</th>
                    <th className="num">Units Sold</th>
                    <th className="num">Avg Price</th>
                    <th className="num">Total Revenue</th>
                    <th className="num">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {byProduct.map((p, idx) => (
                    <tr key={p.product}>
                      <td style={{ color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{p.product}</td>
                      <td>
                        <span className="badge badge-slate">{p.category}</span>
                      </td>
                      <td className="num tabular-nums">{p.orders}</td>
                      <td className="num tabular-nums">{p.quantity}</td>
                      <td className="num tabular-nums">{formatCurrency(p.avgUnitPrice)}</td>
                      <td className="num tabular-nums" style={{ fontWeight: 700 }}>
                        {formatCurrency(p.revenue)}
                      </td>
                      <td className="num tabular-nums">
                        <span className="badge badge-blue">{p.share.toFixed(1)}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
