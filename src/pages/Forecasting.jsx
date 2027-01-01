import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CalendarDays,
  Download,
  Info,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../data/DataContext';
import ChartCard from '../components/ChartCard';
import KpiCard from '../components/KpiCard';
import EmptyState from '../components/EmptyState';
import { generateSalesForecast } from '../utils/forecastUtils';
import { triggerCsvDownload } from '../utils/dataUtils';
import {
  formatCompactCurrency,
  formatCurrency,
  formatShortDate,
} from '../utils/formatUtils';

function ForecastTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined);
  if (rows.length === 0) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{label}</div>
      {rows.map((entry, idx) => (
        <div key={idx} className="chart-tooltip-row">
          <span className="chart-tooltip-key">
            <span
              className="tooltip-swatch"
              style={{ backgroundColor: entry.color || '#2563eb' }}
            />
            {entry.name}
          </span>
          <strong className="tabular-nums">{formatCurrency(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function Forecasting() {
  const { rows, loading } = useData();
  const [method, setMethod] = useState('linear'); // 'linear' | 'moving_average'
  const [horizonDays, setHorizonDays] = useState(7); // 7 | 30
  const [lookbackDays, setLookbackDays] = useState(30); // 30 | 60 | 90
  const [maWindow, setMaWindow] = useState(7); // 7 | 14
  const [exportError, setExportError] = useState('');

  const forecast = useMemo(
    () => generateSalesForecast(rows, { method, horizonDays, lookbackDays, maWindow }),
    [rows, method, horizonDays, lookbackDays, maWindow]
  );

  const exportForecastCsv = () => {
    if (!forecast) return;
    setExportError('');
    try {
      const header = 'Forecast_Day,Date,Predicted_Revenue,Method';
      const lines = forecast.forecastRows.map(
        (r) => `${r.dayOffset},${r.date},${r.predictedRevenue.toFixed(2)},"${forecast.modelDetails.name}"`
      );
      triggerCsvDownload([header, ...lines].join('\n') + '\n', `sales-forecast-${horizonDays}d-${method}.csv`);
    } catch (err) {
      setExportError(err?.message || 'Failed to export forecast CSV.');
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
        <p className="card-subtitle">Generating sales forecast...</p>
      </div>
    );
  }

  if (rows.length === 0 || !forecast) {
    return <EmptyState />;
  }

  const trendTone =
    forecast.trendDirection === 'Upward'
      ? 'emerald'
      : forecast.trendDirection === 'Downward'
        ? 'rose'
        : 'amber';

  const TrendIcon =
    forecast.trendDirection === 'Upward'
      ? TrendingUp
      : forecast.trendDirection === 'Downward'
        ? TrendingDown
        : Activity;

  return (
    <div className="section-stack">
      {/* Forecast Controls */}
      <section className="card card-padded">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BrainCircuit size={18} color="#7c3aed" /> Simple &amp; Explainable AI Forecasting Controls
            </h2>
            <p className="card-subtitle">
              Choose a transparent statistical forecasting method, lookback window, and prediction horizon
            </p>
          </div>
          <span className="badge badge-purple">{forecast.modelDetails.name}</span>
        </div>

        <div className="filter-bar" style={{ alignItems: 'center', gap: 18 }}>
          <div className="field-group">
            <span className="field-label">Forecasting Method</span>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${method === 'linear' ? 'active purple' : ''}`}
                onClick={() => setMethod('linear')}
              >
                Linear Regression
              </button>
              <button
                type="button"
                className={`seg-btn ${method === 'moving_average' ? 'active purple' : ''}`}
                onClick={() => setMethod('moving_average')}
              >
                Moving Average
              </button>
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Forecast Horizon</span>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${horizonDays === 7 ? 'active' : ''}`}
                onClick={() => setHorizonDays(7)}
              >
                Next 7 Days
              </button>
              <button
                type="button"
                className={`seg-btn ${horizonDays === 30 ? 'active' : ''}`}
                onClick={() => setHorizonDays(30)}
              >
                Next 30 Days
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="lookback-select">Historical Window</label>
            <select
              id="lookback-select"
              className="select-control"
              value={lookbackDays}
              onChange={(e) => setLookbackDays(Number(e.target.value))}
            >
              <option value={30}>Last 30 Days</option>
              <option value={60}>Last 60 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>

          {method === 'moving_average' && (
            <div className="field-group">
              <label className="field-label" htmlFor="ma-window-select">MA Window</label>
              <select
                id="ma-window-select"
                className="select-control"
                value={maWindow}
                onChange={(e) => setMaWindow(Number(e.target.value))}
              >
                <option value={7}>7-Day Window</option>
                <option value={14}>14-Day Window</option>
              </select>
            </div>
          )}
        </div>

        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span className="formula-pill">{forecast.modelDetails.formula}</span>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            History used: <strong>{forecast.historyDaysUsed} days</strong> ending{' '}
            <strong>{formatShortDate(forecast.forecastStartDate)}</strong> · MAE:{' '}
            <strong>{formatCurrency(forecast.modelDetails.mae)}</strong>
            {typeof forecast.modelDetails.rSquared === 'number' && (
              <>
                {' '}
                · R²: <strong>{forecast.modelDetails.rSquared.toFixed(3)}</strong>
              </>
            )}
          </span>
        </div>
      </section>

      {/* Forecast KPI Cards */}
      <section className="kpi-grid">
        <KpiCard
          label={`Forecasted Revenue (${horizonDays}d)`}
          value={formatCurrency(forecast.forecastedTotal)}
          icon={Sparkles}
          tone="purple"
          subtitle={`Prior ${horizonDays}d pace: ${formatCurrency(forecast.priorPeriodTotal)}`}
        />
        <KpiCard
          label="Projected Daily Average"
          value={formatCurrency(forecast.forecastedDailyAvg)}
          icon={CalendarDays}
          tone="blue"
          subtitle={`Recent daily avg: ${formatCurrency(forecast.priorDailyAvg)}`}
        />
        <KpiCard
          label="Expected Sales Growth"
          value={`${forecast.expectedGrowthPct > 0 ? '+' : ''}${forecast.expectedGrowthPct.toFixed(1)}%`}
          icon={TrendIcon}
          tone={trendTone}
          delta={forecast.expectedGrowthPct}
          deltaLabel={`vs preceding ${horizonDays}-day pace`}
        />
        <KpiCard
          label="Sales Trend Direction"
          value={forecast.trendDirection}
          icon={Activity}
          tone={trendTone}
          subtitle={
            method === 'linear'
              ? `Slope: ${forecast.modelDetails.slope >= 0 ? '+' : ''}${formatCurrency(forecast.modelDetails.slope)} / day`
              : `${forecast.modelDetails.window}-day rolling average`
          }
        />
      </section>

      {/* Main Actual vs Predicted Chart */}
      <ChartCard
        title="Actual vs. Predicted Daily Sales"
        subtitle="Solid blue shows historical sales; dashed purple shows projected future revenue"
        action={
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportForecastCsv}>
            <Download size={14} /> Export Forecast CSV
          </button>
        }
      >
        {exportError && (
          <div className="callout rose" style={{ marginBottom: 12 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>{exportError}</div>
          </div>
        )}
        <div className="chart-wrap tall">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast.chartData} margin={{ top: 14, right: 18, left: 4, bottom: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={26}
              />
              <YAxis
                tickFormatter={formatCompactCurrency}
                tick={{ fontSize: 11.5, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip content={<ForecastTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12.5, paddingTop: 6 }} />
              <ReferenceLine
                x={forecast.forecastStartLabel}
                stroke="#64748b"
                strokeDasharray="4 4"
                label={{
                  value: 'Forecast Start',
                  position: 'insideTopRight',
                  fill: '#475569',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Sales"
                stroke="#1d4ed8"
                strokeWidth={2.4}
                dot={forecast.historyDaysUsed <= 35 ? { r: 2.8, fill: '#1d4ed8' } : false}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="trend"
                name={method === 'linear' ? 'Linear Trend Line' : `${forecast.modelDetails.window}d Moving Avg`}
                stroke="#0ea5e9"
                strokeWidth={1.6}
                strokeOpacity={0.75}
                dot={false}
                connectNulls={true}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Sales"
                stroke="#7c3aed"
                strokeWidth={2.8}
                strokeDasharray="6 4"
                dot={horizonDays <= 14 ? { r: 3.5, fill: '#7c3aed' } : false}
                activeDot={{ r: 5, fill: '#6d28d9' }}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* AI-Generated Business Insights */}
      <ChartCard
        title="AI-Generated Business Insights"
        subtitle="Automatically derived directly from your dataset and active forecast calculations"
        action={<span className="badge badge-purple">Live Calculated</span>}
      >
        <div className="insights-grid">
          {forecast.insights.map((ins) => (
            <div key={ins.id} className={`insight-card ${ins.type}`}>
              <h3 className="insight-title">
                {ins.type === 'positive' && <TrendingUp size={15} color="#059669" />}
                {ins.type === 'warning' && <AlertTriangle size={15} color="#d97706" />}
                {ins.type === 'info' && <Sparkles size={15} color="#2563eb" />}
                {ins.type === 'neutral' && <Info size={15} color="#7c3aed" />}
                {ins.title}
              </h3>
              <p className="insight-text">{ins.text}</p>
            </div>
          ))}
        </div>

        <div className="callout blue" style={{ marginTop: 16 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <div className="callout-title">Methodology Transparency Note</div>
            This forecasting module uses lightweight, explainable statistical methods (Ordinary Least
            Squares Linear Regression and Simple Moving Average) calculated directly in your browser
            from historical daily revenue. It does not claim to use deep learning or enterprise black-box
            ML models.
          </div>
        </div>
      </ChartCard>

      {/* Period Comparison + Daily Schedule */}
      <div className="chart-grid-2">
        <ChartCard
          title="Historical vs. Forecasted Period Revenue"
          subtitle={`Direct comparison between previous ${horizonDays} days and projected next ${horizonDays} days`}
        >
          <div className="chart-wrap short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={forecast.periodComparison}
                margin={{ top: 12, right: 20, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11.5, fill: '#334155', fontWeight: 600 }}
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
                <Tooltip content={<ForecastTooltip />} />
                <Bar dataKey="revenue" name="Total Revenue" radius={[6, 6, 0, 0]} barSize={68}>
                  {forecast.periodComparison.map((entry) => (
                    <Cell key={entry.period} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Daily Forecast Schedule"
          subtitle={`Predicted daily revenue for the next ${horizonDays} days`}
        >
          <div className="table-scroll" style={{ maxHeight: 260, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Date</th>
                  <th className="num">Predicted Revenue</th>
                </tr>
              </thead>
              <tbody>
                {forecast.forecastRows.map((item) => (
                  <tr key={item.date}>
                    <td>
                      <span className="badge badge-purple">Day +{item.dayOffset}</span>
                    </td>
                    <td>{formatShortDate(item.date)}</td>
                    <td className="num tabular-nums" style={{ fontWeight: 700, color: '#5b21b6' }}>
                      {formatCurrency(item.predictedRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
