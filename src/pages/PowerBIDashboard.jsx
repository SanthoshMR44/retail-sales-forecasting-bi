import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Maximize2,
  PieChart,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { isOfficialPowerBiHost, isValidPowerBiUrl, useData } from '../data/DataContext';
import ChartCard from '../components/ChartCard';
import { downloadSampleCsv } from '../utils/dataUtils';

const PLANNED_VISUALS = [
  {
    title: '1. Total Sales Revenue',
    visualType: 'Card Visual',
    desc: 'KPI card displaying SUM(Total_Sales), plus Total Orders and Total Quantity cards.',
    fields: 'Total_Sales, Order_ID, Quantity',
  },
  {
    title: '2. Monthly Sales Trends',
    visualType: 'Line Chart',
    desc: 'Interactive monthly revenue progression with year-over-year hover tooltips.',
    fields: 'Order_Date (Month), Total_Sales',
  },
  {
    title: '3. Category-Wise Revenue',
    visualType: 'Pie / Donut Chart',
    desc: 'Proportional revenue contribution across Electronics, Home & Kitchen, Apparel, Fitness, and Accessories.',
    fields: 'Category, Total_Sales',
  },
  {
    title: '4. Top-Selling Products',
    visualType: 'Clustered Bar Chart',
    desc: 'Ranked horizontal bar chart comparing revenue across all 15 retail products.',
    fields: 'Product_Name, Total_Sales',
  },
  {
    title: '5. Sales Quantity Analysis',
    visualType: 'Column Chart',
    desc: 'Total units sold broken down by category and selectable via slicers.',
    fields: 'Category, Quantity',
  },
  {
    title: '6. Regional Sales Performance',
    visualType: 'Bar / Map Visual',
    desc: 'Compare sales volume and revenue across North, South, East, and West regions.',
    fields: 'Region, Total_Sales, Quantity',
  },
];

const DAX_MEASURES = `Total Revenue = SUM('sample-sales'[Total_Sales])
Total Orders = DISTINCTCOUNT('sample-sales'[Order_ID])
Total Units Sold = SUM('sample-sales'[Quantity])
Average Order Value = DIVIDE([Total Revenue], [Total Orders], 0)`;

const ENV_SNIPPET = `VITE_POWERBI_EMBED_URL=https://app.powerbi.com/view?r=YOUR_PUBLISHED_REPORT_CODE`;

export default function PowerBIDashboard() {
  const {
    activePowerBiUrl,
    powerBiSource,
    envPowerBiUrl,
    powerBiOverride,
    setPowerBiOverride,
  } = useData();

  const [urlInput, setUrlInput] = useState(powerBiOverride);
  const [urlError, setUrlError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [iframeKey, setIframeKey] = useState(0);
  const [downloadError, setDownloadError] = useState('');
  const frameWrapRef = useRef(null);

  const isOfficial = activePowerBiUrl ? isOfficialPowerBiHost(activePowerBiUrl) : false;

  const handleDownloadSample = async () => {
    setDownloadError('');
    try {
      await downloadSampleCsv();
    } catch (err) {
      setDownloadError(err?.message || 'Failed to download sample-sales.csv.');
    }
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Clipboard API may be restricted in some browsers
    }
  };

  const handleSaveOverride = (e) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setPowerBiOverride('');
      setUrlError('');
      return;
    }
    if (!isValidPowerBiUrl(trimmed)) {
      setUrlError(
        'Use an HTTPS Power BI report URL from app.powerbi.com with a /view?r=... or /reportEmbed?reportId=... path.'
      );
      return;
    }
    setUrlError('');
    setPowerBiOverride(trimmed);
    setIframeKey((k) => k + 1);
  };

  const handleClearOverride = () => {
    setUrlInput('');
    setUrlError('');
    setPowerBiOverride('');
    setIframeKey((k) => k + 1);
  };

  const handleFullscreen = () => {
    const el = frameWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.();
    }
  };

  return (
    <div className="section-stack">
      {/* Main Novelty Header */}
      <section className="page-hero">
        <div>
          <span className="hero-eyebrow">
            <PieChart size={13} /> Core Project Novelty · Objective 3
          </span>
          <h2 className="page-hero-title">Microsoft Power BI Interactive Dashboard</h2>
          <p className="page-hero-desc">
            This module embeds your real Microsoft Power BI report built from the exact same{' '}
            <code>sample-sales.csv</code> dataset used throughout this React application.
          </p>
        </div>
        <div className="hero-actions">
          <span
            className="badge"
            style={{
              background: activePowerBiUrl ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.24)',
              color: activePowerBiUrl ? '#a7f3d0' : '#fde68a',
              padding: '6px 12px',
              fontSize: 12,
            }}
          >
            {activePowerBiUrl ? (
              <>
                <CheckCircle2 size={14} /> Connected ({powerBiSource === 'env' ? '.env' : 'Preview URL'})
              </>
            ) : (
              <>
                <AlertTriangle size={14} /> Report Not Yet Connected
              </>
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="btn btn-hero-glass btn-sm"
          >
            <Download size={14} /> Download CSV for Power BI
          </button>
        </div>
      </section>

      {/* Embedded Report OR Professional Placeholder */}
      {downloadError && (
        <div className="callout rose">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{downloadError}</div>
        </div>
      )}
      {activePowerBiUrl ? (
        <ChartCard
          title="Live Microsoft Power BI Report"
          subtitle={
            isOfficial
              ? `Embedded from ${powerBiSource === 'env' ? 'VITE_POWERBI_EMBED_URL' : 'local browser configuration'}`
              : 'Embedded from custom URL (verify that this is a trusted Microsoft Power BI embed link)'
          }
          action={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIframeKey((k) => k + 1)}
              >
                <RefreshCw size={13} /> Reload
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleFullscreen}
              >
                <Maximize2 size={13} /> Fullscreen
              </button>
              <a
                href={activePowerBiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-navy btn-sm"
              >
                <ExternalLink size={13} /> Open Report
              </a>
            </div>
          }
        >
          {!isOfficial && (
            <div className="callout amber" style={{ marginBottom: 14 }}>
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div className="callout-title">Non-Power BI Host Detected</div>
                The configured URL does not appear to be hosted on <code>app.powerbi.com</code>.
                Confirm it is a valid Power BI embed endpoint if the frame appears blank.
              </div>
            </div>
          )}

          <div className="pbi-frame-wrapper" ref={frameWrapRef}>
            <iframe
              key={iframeKey}
              title="Microsoft Power BI Retail Sales Report"
              src={activePowerBiUrl}
              allowFullScreen
            />
          </div>
        </ChartCard>
      ) : (
        <section className="pbi-placeholder">
          <div className="pbi-placeholder-icon">
            <BarChart2 size={30} />
          </div>
          <span className="badge badge-amber">Awaiting Power BI Embed URL</span>
          <h2 className="card-title" style={{ fontSize: 19 }}>
            Connect Your Published Microsoft Power BI Report
          </h2>
          <p className="card-subtitle" style={{ maxWidth: 620, fontSize: 13.5 }}>
            To keep this integration genuine, no fake React chart is shown here in place of Power BI.
            Import <strong>sample-sales.csv</strong> into Microsoft Power BI Desktop, build your
            interactive report using the blueprints below, publish it, and paste the embed URL into{' '}
            <code>.env</code> (<code>VITE_POWERBI_EMBED_URL</code>) or the quick tester below.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" onClick={handleDownloadSample} className="btn btn-navy">
              <Download size={15} /> Download sample-sales.csv
            </button>
            <a href="#powerbi-guide" className="btn btn-secondary">
              View Step-by-Step Setup Guide
            </a>
          </div>
        </section>
      )}

      {/* Security Notice */}
      <div className="callout amber">
        <ShieldAlert size={19} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <div className="callout-title">Important Security Notice for Power BI Publish to Web</div>
          Use <strong>Publish to web (public)</strong> ONLY for non-sensitive demonstration data
          such as <code>sample-sales.csv</code>, since publicly published Power BI reports can be
          accessed by anyone with the link. Never expose confidential business records, personal
          customer data, or private credentials.
        </div>
      </div>

      {/* Quick URL Configuration Card */}
      <ChartCard
        title="Embed URL Configuration"
        subtitle="Production uses VITE_POWERBI_EMBED_URL in .env / Netlify. You can also test a URL right here in your browser."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12.5, color: '#475569' }}>
            <strong>Environment variable status:</strong>{' '}
            {isValidPowerBiUrl(envPowerBiUrl) ? (
              <span className="badge badge-emerald">Configured in .env</span>
            ) : (
              <span className="badge badge-slate">Not set (still placeholder or empty)</span>
            )}
          </div>

          <form onSubmit={handleSaveOverride} className="filter-bar" style={{ alignItems: 'flex-end' }}>
            <div className="field-group grow">
              <label className="field-label" htmlFor="pbi-url-input">
                Power BI Embed URL (optional local preview override)
              </label>
              <input
                id="pbi-url-input"
                type="url"
                className="input-control"
                placeholder="https://app.powerbi.com/view?r=..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Link2 size={15} /> Connect URL
            </button>
            {powerBiOverride && (
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={handleClearOverride}
              >
                <Trash2 size={14} /> Clear Override
              </button>
            )}
          </form>
          {urlError && (
            <div style={{ color: '#e11d48', fontSize: 12.5, fontWeight: 600 }}>{urlError}</div>
          )}
        </div>
      </ChartCard>

      {/* Planned Power BI Visual Blueprints */}
      <ChartCard
        title="Required Power BI Dashboard Visuals"
        subtitle="Design checklist to recreate inside Microsoft Power BI Desktop using sample-sales.csv (plus Date, Category, and Region slicers)"
      >
        <div className="blueprint-grid">
          {PLANNED_VISUALS.map((item) => (
            <div key={item.title} className="blueprint-card">
              <div className="blueprint-head">
                <h3 className="blueprint-title">{item.title}</h3>
              </div>
              <div>
                <span className="badge badge-blue">{item.visualType}</span>
              </div>
              <p className="blueprint-meta">{item.desc}</p>
              <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#334155' }}>
                <strong>Fields:</strong> <code>{item.fields}</code>
              </p>
            </div>
          ))}
        </div>
      </ChartCard>

      {/* Step-by-Step Guide */}
      <div id="powerbi-guide">
        <ChartCard
          title="Step-by-Step Power BI Desktop &amp; Publish Guide"
          subtitle="Follow these steps to build, publish, and embed your actual Power BI report into this site"
        >
          <ol className="steps-list">
            <li className="step-item">
              <span className="step-number">1</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>Download and import the retail dataset into Power BI Desktop</strong>
                <p className="card-subtitle">
                  Open Microsoft Power BI Desktop → <em>Get Data</em> → <em>Text/CSV</em> → select{' '}
                  <code>public/sample-sales.csv</code>. Verify column types: <code>Order_Date</code>{' '}
                  as Date, <code>Quantity</code> as Whole Number, <code>Unit_Price</code> and{' '}
                  <code>Total_Sales</code> as Decimal Number, then click <em>Load</em>.
                </p>
              </div>
            </li>

            <li className="step-item">
              <span className="step-number">2</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>Create DAX measures (optional but recommended)</strong>
                <p className="card-subtitle">
                  Go to <em>Modeling → New measure</em> and paste these measures for crisp KPI cards
                  and tooltips:
                </p>
                <div className="code-block">
                  <button
                    type="button"
                    className="copy-inline-btn"
                    onClick={() => handleCopy('dax', DAX_MEASURES)}
                  >
                    {copiedId === 'dax' ? <Check size={12} /> : <Copy size={12} />}
                    {copiedId === 'dax' ? 'Copied' : 'Copy'}
                  </button>
                  <pre style={{ margin: 0 }}>{DAX_MEASURES}</pre>
                </div>
              </div>
            </li>

            <li className="step-item">
              <span className="step-number">3</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>Build the interactive report visuals and slicers</strong>
                <p className="card-subtitle">
                  Add the 6 visualizations listed above (Card, Line Chart, Pie/Donut, Bar Chart,
                  Column Chart, Regional Chart) plus a <em>Table</em> visual of orders and{' '}
                  <em>Slicers</em> for <code>Category</code>, <code>Region</code>, and{' '}
                  <code>Order_Date</code>. Save as <code>RetailPulse-Sales-BI.pbix</code>.
                </p>
              </div>
            </li>

            <li className="step-item">
              <span className="step-number">4</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>Publish to Power BI Service &amp; generate embed link</strong>
                <p className="card-subtitle">
                  Click <em>Home → Publish</em> in Power BI Desktop and choose{' '}
                  <em>My Workspace</em>. Open the report on{' '}
                  <a
                    href="https://app.powerbi.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#2563eb', fontWeight: 600 }}
                  >
                    app.powerbi.com
                  </a>{' '}
                  → <em>File → Embed report → Publish to web (public)</em> (for non-sensitive demo
                  data only) and copy the <code>https://app.powerbi.com/view?r=...</code> URL from
                  the iframe <code>src</code> attribute.
                </p>
              </div>
            </li>

            <li className="step-item">
              <span className="step-number">5</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>Configure <code>VITE_POWERBI_EMBED_URL</code> locally &amp; on Netlify</strong>
                <p className="card-subtitle">
                  Copy <code>.env.example</code> to <code>.env</code> and insert your link (then
                  restart <code>npm run dev</code> or redeploy on Netlify with the same variable in{' '}
                  <em>Site settings → Environment variables</em>):
                </p>
                <div className="code-block">
                  <button
                    type="button"
                    className="copy-inline-btn"
                    onClick={() => handleCopy('env', ENV_SNIPPET)}
                  >
                    {copiedId === 'env' ? <Check size={12} /> : <Copy size={12} />}
                    {copiedId === 'env' ? 'Copied' : 'Copy'}
                  </button>
                  <pre style={{ margin: 0 }}>{ENV_SNIPPET}</pre>
                </div>
              </div>
            </li>
          </ol>
        </ChartCard>
      </div>
    </div>
  );
}
