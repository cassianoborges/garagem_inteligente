import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import AuthGuard from './components/AuthGuard';

// Pages
import LoginPage        from './pages/LoginPage';
import HomePage         from './pages/HomePage';
import DashboardPage    from './pages/DashboardPage';
import NewVehiclePage   from './pages/NewVehiclePage';
import ConfirmPage      from './pages/ConfirmPage';
import DetailPage       from './pages/DetailPage';
import EditPage         from './pages/EditPage';
import ArenaPage        from './pages/ArenaPage';
import ArenaDetailPage  from './pages/ArenaDetailPage';
import LeadsPage        from './pages/LeadsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected */}
          <Route path="/" element={
            <AuthGuard><HomePage /></AuthGuard>
          } />
          <Route path="/novo" element={
            <AuthGuard><NewVehiclePage /></AuthGuard>
          } />
          <Route path="/confirmar" element={
            <AuthGuard><ConfirmPage /></AuthGuard>
          } />
          <Route path="/veiculo/:id" element={
            <AuthGuard><DetailPage /></AuthGuard>
          } />
          <Route path="/veiculo/:id/editar" element={
            <AuthGuard><EditPage /></AuthGuard>
          } />

          <Route path="/dashboard" element={
            <AuthGuard><DashboardPage /></AuthGuard>
          } />

          <Route path="/leads" element={
            <AuthGuard><LeadsPage /></AuthGuard>
          } />

          {/* Public Arena */}
          <Route path="/arena" element={<ArenaPage />} />
          <Route path="/arena/:id" element={<ArenaDetailPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
