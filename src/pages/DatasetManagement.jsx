import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useData } from '../data/DataContext';
import ChartCard from '../components/ChartCard';
import {
  REQUIRED_COLUMNS,
  computeKpis,
  downloadSampleCsv,
  getUniqueValues,
  rowsToCsvString,
  triggerCsvDownload,
} from '../utils/dataUtils';
import { formatCurrency, formatNumber, formatShortDate } from '../utils/formatUtils';

const PAGE_SIZE = 15;

export default function DatasetManagement() {
  const {
    rows,
    loading,
    loadError,
    sourceInfo,
    loadSampleDataset,
    uploadCsvFile,
    clearDataset,
  } = useData();

  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState(null); // { ok, message }
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortField, setSortField] = useState('Order_Date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const kpis = useMemo(() => computeKpis(rows), [rows]);
  const categories = useMemo(() => getUniqueValues(rows, 'Category'), [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (categoryFilter !== 'All' && r.Category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.Order_ID.toLowerCase().includes(q) ||
        r.Product_Name.toLowerCase().includes(q) ||
        r.Category.toLowerCase().includes(q) ||
        r.Region.toLowerCase().includes(q) ||
        r.Order_Date.includes(q)
      );
    });

    list.sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [rows, search, categoryFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRows, safePage]
  );

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'Order_Date' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const processFile = async (file) => {
    if (!file) return;
    const result = await uploadCsvFile(file);
    setUploadFeedback({ ok: result.ok, message: result.message });
    setPage(1);
    setSearch('');
    setCategoryFilter('All');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleDownloadSample = async () => {
    try {
      await downloadSampleCsv();
      setUploadFeedback({
        ok: true,
        message: 'Downloaded sample-sales.csv successfully.',
      });
    } catch (err) {
      setUploadFeedback({
        ok: false,
        message: err?.message || 'Could not download sample-sales.csv.',
      });
    }
  };

  const handleExportCurrent = () => {
    if (rows.length === 0) return;
    try {
      triggerCsvDownload(rowsToCsvString(rows), `retail-sales-export-${rows.length}-rows.csv`);
      setUploadFeedback({
        ok: true,
        message: `Exported ${rows.length} row(s) to CSV.`,
      });
    } catch (err) {
      setUploadFeedback({
        ok: false,
        message: err?.message || 'Could not export CSV file.',
      });
    }
  };

  const handleRestoreSample = async () => {
    const result = await loadSampleDataset({ clearStorage: true });
    setUploadFeedback(
      result?.ok
        ? {
            ok: true,
            message: `Restored default sample-sales.csv dataset (${result.rows} retail orders).`,
          }
        : {
            ok: false,
            message: result?.message || loadError || 'Could not restore the sample dataset.',
          }
    );
    setPage(1);
    setSearch('');
    setCategoryFilter('All');
  };

  const handleClear = () => {
    clearDataset();
    setUploadFeedback({
      ok: false,
      message: 'Active dataset cleared. Restore the sample dataset or upload a new CSV to resume.',
    });
    setPage(1);
  };

  return (
    <div className="section-stack">
      {/* Dataset Status Summary */}
      <section className="card card-padded">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileSpreadsheet size={18} color="#2563eb" /> Active Dataset Overview
            </h2>
            <p className="card-subtitle">
              All CSV processing and validation runs directly in your browser using PapaParse — no database required.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadSample}
            >
              <Download size={14} /> Sample CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportCurrent}
              disabled={rows.length === 0}
            >
              <Download size={14} /> Export Current
            </button>
            {sourceInfo.type !== 'sample' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleRestoreSample}
              >
                <RefreshCw size={14} /> Restore Sample
              </button>
            )}
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={handleClear}
              disabled={rows.length === 0}
            >
              <Trash2 size={14} /> Clear Dataset
            </button>
          </div>
        </div>

        <div className="chart-grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <div className="blueprint-card">
            <span className="blueprint-meta">Source File</span>
            <strong style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {sourceInfo.fileName}
            </strong>
            <span className={`badge ${sourceInfo.type === 'uploaded' ? 'badge-purple' : sourceInfo.type === 'sample' ? 'badge-emerald' : 'badge-slate'}`} style={{ alignSelf: 'flex-start' }}>
              {sourceInfo.type === 'uploaded'
                ? 'Custom Upload'
                : sourceInfo.type === 'sample'
                  ? 'Default Sample'
                  : 'Cleared'}
            </span>
          </div>
          <div className="blueprint-card">
            <span className="blueprint-meta">Valid Records</span>
            <strong className="tabular-nums" style={{ fontSize: 20 }}>{formatNumber(rows.length)}</strong>
            <span className="blueprint-meta">
              {sourceInfo.errors.length} skipped · {sourceInfo.warnings.length} warnings
            </span>
          </div>
          <div className="blueprint-card">
            <span className="blueprint-meta">Total Revenue</span>
            <strong className="tabular-nums" style={{ fontSize: 20 }}>{formatCurrency(kpis.totalRevenue)}</strong>
            <span className="blueprint-meta">{formatNumber(kpis.totalUnits)} units sold</span>
          </div>
          <div className="blueprint-card">
            <span className="blueprint-meta">Date Range</span>
            <strong style={{ fontSize: 13.5 }}>
              {kpis.dateRange.start
                ? `${formatShortDate(kpis.dateRange.start)}`
                : '—'}
            </strong>
            <span className="blueprint-meta">
              {kpis.dateRange.end ? `to ${formatShortDate(kpis.dateRange.end)}` : 'No active dates'}
            </span>
          </div>
        </div>
      </section>

      {/* CSV Upload Dropzone */}
      <ChartCard
        title="Upload Custom Retail Sales CSV"
        subtitle={`Required columns: ${REQUIRED_COLUMNS.join(', ')} (Total_Sales & Region auto-fill if omitted)`}
      >
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="dropzone-icon">
            <Upload size={22} />
          </div>
          <strong style={{ fontSize: 14.5 }}>
            Drag &amp; drop a CSV file here, or click to browse
          </strong>
          <span className="card-subtitle">
            Parsed locally with PapaParse. Invalid rows are automatically flagged and skipped.
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={(e) => processFile(e.target.files?.[0])}
          />
        </div>

        {loadError && (
          <div className="callout rose" style={{ marginTop: 14 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>{loadError}</div>
          </div>
        )}

        {uploadFeedback && (
          <div
            className={`callout ${uploadFeedback.ok ? 'emerald' : 'amber'}`}
            style={{ marginTop: 14 }}
          >
            {uploadFeedback.ok ? (
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            ) : (
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            )}
            <div>{uploadFeedback.message}</div>
          </div>
        )}

        {/* Validation Details */}
        {(sourceInfo.errors.length > 0 || sourceInfo.warnings.length > 0) && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sourceInfo.errors.length > 0 && (
              <div className="callout rose">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div className="callout-title">
                    {sourceInfo.errors.length} Row Error(s) Skipped During Validation
                  </div>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5 }}>
                    {sourceInfo.errors.slice(0, 10).map((err, i) => (
                      <li key={i}>
                        {err.row > 0 ? `Row ${err.row}: ` : ''}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {sourceInfo.warnings.length > 0 && (
              <div className="callout amber">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div className="callout-title">
                    {sourceInfo.warnings.length} Validation Warning(s)
                  </div>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5 }}>
                    {sourceInfo.warnings.slice(0, 10).map((warn, i) => (
                      <li key={i}>{warn}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </ChartCard>

      {/* Dataset Records Table */}
      <ChartCard
        title="Dataset Records Explorer"
        subtitle={`Showing ${filteredRows.length} matching transaction(s)`}
        action={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                }}
              />
              <input
                type="text"
                className="input-control"
                style={{ paddingLeft: 30, minWidth: 200 }}
                placeholder="Search order, product, region..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="select-control"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {loading ? (
          <div style={{ padding: 36, display: 'flex', justifyContent: 'center' }}>
            <div className="spinner" />
          </div>
        ) : rows.length === 0 ? (
          <div style={{ padding: '28px 12px', textAlign: 'center' }}>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              No dataset is currently loaded. Upload a CSV above or restore the sample dataset.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleRestoreSample}>
              <RefreshCw size={14} /> Restore Sample Dataset
            </button>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => toggleSort('Order_ID')}>
                      Order ID <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('Order_Date')}>
                      Date <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('Product_Name')}>
                      Product <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                    <th>Category</th>
                    <th>Region</th>
                    <th className="num sortable" onClick={() => toggleSort('Quantity')}>
                      Qty <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                    <th className="num sortable" onClick={() => toggleSort('Unit_Price')}>
                      Unit Price <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                    <th className="num sortable" onClick={() => toggleSort('Total_Sales')}>
                      Total Sales <ArrowUpDown size={11} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((row, idx) => (
                    <tr key={`${row.Order_ID}-${idx}`}>
                      <td>
                        <span className="mono-id">{row.Order_ID}</span>
                      </td>
                      <td>{formatShortDate(row.Order_Date)}</td>
                      <td style={{ fontWeight: 500 }}>{row.Product_Name}</td>
                      <td>
                        <span className="badge badge-blue">{row.Category}</span>
                      </td>
                      <td>{row.Region}</td>
                      <td className="num tabular-nums">{row.Quantity}</td>
                      <td className="num tabular-nums">{formatCurrency(row.Unit_Price)}</td>
                      <td className="num tabular-nums" style={{ fontWeight: 700 }}>
                        {formatCurrency(row.Total_Sales)}
                      </td>
                    </tr>
                  ))}
                  {pagedRows.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                        No orders matched your search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span>
                Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> ·{' '}
                {filteredRows.length} total row(s)
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </ChartCard>
    </div>
  );
}
