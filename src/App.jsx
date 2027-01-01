import { lazy, Suspense, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const SalesAnalytics = lazy(() => import('./pages/SalesAnalytics'));
const Forecasting = lazy(() => import('./pages/Forecasting'));
const PowerBIDashboard = lazy(() => import('./pages/PowerBIDashboard'));
const DatasetManagement = lazy(() => import('./pages/DatasetManagement'));

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-area">
        <Topbar onOpenMenu={() => setSidebarOpen(true)} />

        <main className="page-content">
          <Suspense
            fallback={
              <div className="empty-state" aria-busy="true">
                <div className="spinner" />
                <p className="card-subtitle">Loading workspace...</p>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/analytics" element={<SalesAnalytics />} />
              <Route path="/forecasting" element={<Forecasting />} />
              <Route path="/power-bi" element={<PowerBIDashboard />} />
              <Route path="/dataset" element={<DatasetManagement />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="app-footer">
          <span>
            <strong>AI-Powered Retail Sales Forecasting and Business Intelligence System</strong> · RetailPulse BI
          </span>
          <span>React · Vite · Recharts · PapaParse · Microsoft Power BI · Netlify</span>
        </footer>
      </div>
    </div>
  );
}
