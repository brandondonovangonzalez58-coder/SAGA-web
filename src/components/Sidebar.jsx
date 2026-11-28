
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

import {
  Home,
  BookOpen,
  ClipboardCheck,
  LogOut,
  GraduationCap,
  Library,
  Users2,
  Calendar,
  CalendarDays,
  Shield,
  UserCheck,
  UserPlus,
  ChevronDown,
  Link2,
  QrCode,
  FileSpreadsheet
} from 'lucide-react';

import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const logout = useAuthStore((s) => s.logout);
  const usuario = useAuthStore((s) => s.usuario);
  const navigate = useNavigate();

  const [openMenus, setOpenMenus] = useState({
    academico: true,
    operaciones: true,
    seguridad: true
  });

  // ==========================================
  // CERRAR SESIÓN
  // ==========================================

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  // ==========================================
  // ABRIR Y CERRAR SUBMENÚS
  // ==========================================

  const toggleMenu = (menuKey) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  // ==========================================
  // IDENTIFICAR ROL DEL USUARIO
  // ==========================================

  const normalizarRol = (valor) => {
    if (!valor) return '';

    return String(valor)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  };

  const rolNombre =
    usuario?.rol?.nombre ||
    usuario?.rol?.nombre_rol ||
    usuario?.nombre_rol ||
    (typeof usuario?.rol === 'string' ? usuario.rol : '') ||
    '';

  const idRol = Number(usuario?.id_rol);

  let rolActual = '';

  if (
    normalizarRol(rolNombre).includes('admin') ||
    idRol === 1
  ) {
    rolActual = 'Administrador';
  } else if (
    normalizarRol(rolNombre).includes('docente') ||
    idRol === 2
  ) {
    rolActual = 'Docente';
  } else if (
    normalizarRol(rolNombre).includes('estudiante') ||
    normalizarRol(rolNombre).includes('alumno') ||
    idRol === 3
  ) {
    rolActual = 'Estudiante';
  }

  // ==========================================
  // MENÚ ADMINISTRADOR
  // ==========================================

  const menuAdmin = [
    {
      id: 'principal',
      title: null,
      items: [
        {
          path: '/dashboard',
          name: 'Inicio',
          icon: Home,
          roles: ['Administrador']
        }
      ]
    },
    {
      id: 'academico',
      title: 'Gestión Académica',
      items: [
        {
          path: '/estudiantes',
          name: 'Estudiantes',
          icon: GraduationCap,
          roles: ['Administrador']
        },
        {
          path: '/docentes',
          name: 'Docentes',
          icon: UserCheck,
          roles: ['Administrador']
        },
        {
          path: '/carreras',
          name: 'Carreras',
          icon: Library,
          roles: ['Administrador']
        },
        {
          path: '/grupos',
          name: 'Grupos',
          icon: Users2,
          roles: ['Administrador']
        },
        {
          path: '/materias',
          name: 'Materias',
          icon: BookOpen,
          roles: ['Administrador']
        },
        {
          path: '/sesiones',
          name: 'Sesiones',
          icon: Calendar,
          roles: ['Administrador']
        },
        {
          path: '/periodos',
          name: 'Periodos',
          icon: CalendarDays,
          roles: ['Administrador']
        }
      ]
    },
    {
      id: 'operaciones',
      title: 'Operaciones',
      items: [
        {
          path: '/asistencias',
          name: 'Pasar Lista',
          icon: ClipboardCheck,
          roles: ['Administrador']
        },
        {
          path: '/generar-qr',
          name: 'Generar QR',
          icon: QrCode,
          roles: ['Administrador']
        },
        {
          path: '/reportes',
          name: 'Reportes',
          icon: FileSpreadsheet,
          roles: ['Administrador']
        }
      ]
    },
    {
      id: 'seguridad',
      title: 'Seguridad',
      items: [
        {
          path: '/usuarios',
          name: 'Usuarios',
          icon: UserPlus,
          roles: ['Administrador']
        },
        {
          path: '/roles',
          name: 'Roles',
          icon: Shield,
          roles: ['Administrador']
        },
        {
          path: '/asignaciones',
          name: 'Asignaciones',
          icon: Link2,
          roles: ['Administrador']
        }
      ]
    }
  ];

  // ==========================================
  // MENÚ DOCENTE
  // ==========================================

  const menuDocente = [
    {
      id: 'principal',
      title: null,
      items: [
        {
          path: '/dashboard',
          name: 'Inicio',
          icon: Home,
          roles: ['Docente']
        }
      ]
    },
    {
      id: 'operaciones',
      title: 'Operaciones',
      items: [
        {
          path: '/reportes',
          name: 'Reportes',
          icon: FileSpreadsheet,
          roles: ['Docente']
        }
      ]
    }
  ];

  // ==========================================
  // MENÚ ESTUDIANTE
  // ==========================================

  const menuAlumno = [
    {
      id: 'principal',
      title: null,
      items: [
        {
          path: '/alumno-dashboard',
          name: 'Inicio',
          icon: Home,
          roles: ['Estudiante']
        }
      ]
    }
  ];

  // ==========================================
  // SELECCIONAR MENÚ
  // ==========================================

  let menuGroups = [];

  if (rolActual === 'Administrador') {
    menuGroups = menuAdmin;
  } else if (rolActual === 'Docente') {
    menuGroups = menuDocente;
  } else if (rolActual === 'Estudiante') {
    menuGroups = menuAlumno;
  }

  const filteredGroups = menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.roles.includes(rolActual)
      )
    }))
    .filter((group) => group.items.length > 0);

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <aside className="w-64 bg-white/[0.02] backdrop-blur-[30px] border-r border-white/[0.08] text-white flex flex-col h-screen fixed left-0 top-0 z-20">

      {/* LOGOTIPO */}

      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/[0.08] shrink-0">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{
            repeat: Infinity,
            duration: 4,
            ease: 'easeInOut'
          }}
        >
          <GraduationCap
            size={32}
            className="text-[#3b82f6] drop-shadow-[0_0_10px_rgba(59,130,246,0.8)]"
          />
        </motion.div>

        <div>
          <h1 className="text-2xl font-bold tracking-wider leading-none drop-shadow-md">
            SAGA
          </h1>

          <p className="text-[10px] text-[#a3a3a3] mt-1 font-light">
            {rolActual || 'Rol no identificado'}
          </p>
        </div>
      </div>

      {/* NAVEGACIÓN */}

      <nav className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar">

        {filteredGroups.map((group) => (
          <div key={group.id} className="mb-2">

            {group.title && (
              <button
                type="button"
                onClick={() => toggleMenu(group.id)}
                className="w-full flex items-center justify-between px-4 py-2 text-xs font-semibold text-[#737373] uppercase tracking-wider hover:text-white transition-colors"
              >
                {group.title}

                <motion.div
                  animate={{
                    rotate: openMenus[group.id] ? 180 : 0
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <ChevronDown size={14} />
                </motion.div>
              </button>
            )}

            <AnimatePresence initial={false}>
              {(openMenus[group.id] || !group.title) && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: 0.3,
                    ease: 'easeInOut'
                  }}
                  className="overflow-hidden space-y-1"
                >

                  {group.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-sm font-medium group ${
                          isActive
                            ? 'bg-[#3b82f6] text-white shadow-[0_0_15px_rgba(59,130,246,0.4)]'
                            : 'text-[#a3a3a3] hover:bg-white/[0.05] hover:text-white'
                        }`
                      }
                    >
                      <motion.div
                        whileHover={{
                          scale: 1.2,
                          rotate: 10
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 10
                        }}
                      >
                        <item.icon size={18} />
                      </motion.div>

                      <span>{item.name}</span>
                    </NavLink>
                  ))}

                </motion.div>
              )}
            </AnimatePresence>

          </div>
        ))}

        {/* AVISO SI NO SE RECONOCE EL ROL */}

        {!rolActual && (
          <p className="text-xs text-yellow-400 px-4 py-3">
            No se pudo identificar el rol de tu usuario.
          </p>
        )}

      </nav>

      {/* CERRAR SESIÓN */}

      <div className="p-3 border-t border-white/[0.08] shrink-0">
        <motion.button
          type="button"
          whileHover={{ x: 5 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl transition-colors"
        >
          <LogOut size={18} />
          <span>Cerrar Sesión</span>
        </motion.button>
      </div>

    </aside>
  );
}
