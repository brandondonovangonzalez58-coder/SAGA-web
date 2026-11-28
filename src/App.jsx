
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';

import Estudiantes from './pages/Estudiantes';
import Docentes from './pages/Docentes';
import Carreras from './pages/Carreras';
import Grupos from './pages/Grupos';
import Materias from './pages/Materias';
import Sesiones from './pages/Sesiones';
import Asistencias from './pages/Asistencias';
import Periodos from './pages/Periodos';
import Roles from './pages/Roles';
import Asignaciones from './pages/Asignaciones';
import Reportes from './pages/Reportes';
import GenerarQR from './pages/GenerarQR';
import AlumnoDashboard from './pages/AlumnoDashboard';
import RegistrarAsistencia from './pages/RegistrarAsistencia';

// IMPORTANTE: importar Usuarios
import Usuarios from './pages/Usuarios';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* LOGIN */}
        <Route path="/login" element={<Login />} />

        {/* RUTA PÚBLICA PARA ESCANEAR QR */}
        <Route
          path="/asistencia-alumno"
          element={<RegistrarAsistencia />}
        />

        {/* RUTAS PROTEGIDAS */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />

          <Route
            path="/alumno-dashboard"
            element={<AlumnoDashboard />}
          />

          <Route path="/estudiantes" element={<Estudiantes />} />
          <Route path="/docentes" element={<Docentes />} />
          <Route path="/carreras" element={<Carreras />} />
          <Route path="/grupos" element={<Grupos />} />
          <Route path="/materias" element={<Materias />} />
          <Route path="/sesiones" element={<Sesiones />} />
          <Route path="/periodos" element={<Periodos />} />

          <Route path="/asistencias" element={<Asistencias />} />
          <Route path="/generar-qr" element={<GenerarQR />} />
          <Route path="/reportes" element={<Reportes />} />

          <Route path="/roles" element={<Roles />} />
          <Route path="/asignaciones" element={<Asignaciones />} />

          {/* RUTA QUE FALTABA */}
          <Route path="/usuarios" element={<Usuarios />} />
        </Route>

        {/* REDIRECCIONES */}
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
