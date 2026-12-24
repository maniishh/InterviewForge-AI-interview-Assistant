import { Routes, Route, Navigate } from 'react-router-dom';
import useAuth from './hooks/useAuth';

import ProtectedRoute from './components/layout/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import Spinner from './components/ui/Spinner';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Setup from './pages/Setup';
import Interview from './pages/Interview';
import Feedback from './pages/Feedback';
import History from './pages/History';
import Analytics from './pages/Analytics';
import Roadmap from './pages/Roadmap';
import Settings from './pages/Settings';
import Features from './pages/Features';

const WithDashboard = ({ children }) => (
  <ProtectedRoute>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

const App = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base">
        <Spinner size="xl" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/features" element={<Features />} />

      <Route
        path="/dashboard"
        element={
          <WithDashboard>
            <Dashboard />
          </WithDashboard>
        }
      />

      <Route
        path="/setup"
        element={
          <WithDashboard>
            <Setup />
          </WithDashboard>
        }
      />

      <Route
        path="/interview"
        element={
          <ProtectedRoute>
            <Interview />
          </ProtectedRoute>
        }
      />

      <Route
        path="/feedback"
        element={
          <WithDashboard>
            <Feedback />
          </WithDashboard>
        }
      />

      <Route
        path="/history"
        element={
          <WithDashboard>
            <History />
          </WithDashboard>
        }
      />

      <Route
        path="/analytics"
        element={
          <WithDashboard>
            <Analytics />
          </WithDashboard>
        }
      />

      <Route
        path="/roadmap"
        element={
          <WithDashboard>
            <Roadmap />
          </WithDashboard>
        }
      />

      <Route
        path="/settings"
        element={
          <WithDashboard>
            <Settings />
          </WithDashboard>
        }
      />

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
