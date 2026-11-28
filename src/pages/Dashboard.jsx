import { useAuthStore } from '../store/authStore';
import AdminDashboard from './AdminDashboard';
import DocenteDashboard from './DocenteDashboard';
import AlumnoDashboard from './AlumnoDashboard';

export default function Dashboard() {
  const usuario = useAuthStore((s) => s.usuario);

  if (!usuario) return null;

  // Detectamos el rol por el ID o por el nombre (por si acaso)
  const idRol = usuario.id_rol;
  const rolNombre = usuario.rol;

  if (idRol === 1 || rolNombre === 'Administrador') {
    return <AdminDashboard />;
  }
  
  if (idRol === 2 || rolNombre === 'Docente') {
    return <DocenteDashboard />;
  }

  return <AlumnoDashboard />;
}