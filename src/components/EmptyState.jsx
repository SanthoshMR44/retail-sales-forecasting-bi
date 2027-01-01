import { Link } from 'react-router-dom';
import { Database, RefreshCw, Upload } from 'lucide-react';
import { useData } from '../data/DataContext';

export default function EmptyState({
  title = 'No Retail Sales Data Loaded',
  description = 'Load the built-in 200-row sample CSV dataset or upload your own CSV file to populate charts, analytics, and sales forecasts.',
}) {
  const { loadSampleDataset } = useData();

  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Database size={26} />
      </div>
      <h2 className="card-title" style={{ fontSize: 18 }}>
        {title}
      </h2>
      <p className="card-subtitle" style={{ maxWidth: 460 }}>
        {description}
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => loadSampleDataset({ clearStorage: true })}
        >
          <RefreshCw size={15} />
          Restore Sample Dataset
        </button>
        <Link to="/dataset" className="btn btn-secondary">
          <Upload size={15} />
          Upload CSV File
        </Link>
      </div>
    </div>
  );
}
