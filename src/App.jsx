import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';

// Importación de todas las páginas
import Estudiantes from './pages/Estudiantes';
import Carreras from './pages/Carreras';
import Grupos from './pages/Grupos';
import Materias from './pages/Materias';
import Sesiones from './pages/Sesiones';
import Asistencias from './pages/Asistencias';
import Periodos from './pages/Periodos';
import Roles from './pages/Roles'; // Opcional

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta Pública */}
        <Route path="/login" element={<Login />} />

        {/* Rutas Privadas (Protegidas por el JWT) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/estudiantes" element={<Estudiantes />} />
          <Route path="/carreras" element={<Carreras />} />
          <Route path="/grupos" element={<Grupos />} />
          <Route path="/materias" element={<Materias />} />
          <Route path="/sesiones" element={<Sesiones />} />
          <Route path="/asistencias" element={<Asistencias />} />
          <Route path="/periodos" element={<Periodos />} />
          <Route path="/roles" element={<Roles />} />
        </Route>

        {/* Redirección por defecto */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}