import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/context/AuthContext';
import { ProtectedRoute } from './auth/components/ProtectedRoute';
import Login from './auth/components/Login';
import Register from './auth/components/Register';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard/Dashboard';
import DataManagement from './pages/DataManagement/DataManagement';
import OptimizationEngine from './pages/OptimizationEngine/OptimizationEngine';
import RetrainEngine from './pages/RetrainEngine/RetrainEngine';
import Results from './pages/Results/Results';
import ParetoExplorer from './pages/Results/ParetoExplorer';
import History from './pages/History/History';
import Reports from './pages/Reports/Reports';
import SystemStatusPage from './pages/System/SystemStatusPage';
import MapsPage from './pages/Maps/MapsPage';
import MapEditorPage from './pages/Maps/MapEditorPage';
import ErrorBoundary from './components/ui/ErrorBoundary';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="data-management" element={<DataManagement />} />
        <Route path="optimization" element={<OptimizationEngine />} />
        <Route path="retrain" element={<RetrainEngine />} />
        <Route path="results" element={<Results />} />
        <Route path="results/:executionId" element={<Results />} />
        <Route path="pareto/:executionId" element={<ParetoExplorer />} />
        <Route path="history" element={<History />} />
        <Route path="reports" element={<Reports />} />
        <Route path="sistema" element={<SystemStatusPage />} />
        <Route path="mapas" element={<MapsPage />} />
        <Route path="mapas/:datasetId" element={<MapEditorPage />} />
      </Route>

      {/* Ruta desconocida → home: ProtectedRoute decide login vs dashboard. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
