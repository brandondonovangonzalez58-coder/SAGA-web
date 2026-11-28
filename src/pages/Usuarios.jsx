
import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import api from '../api/axios';

import {
  Plus,
  X,
  Edit2,
  Trash2,
  Search,
  UserPlus,
  Mail,
  Shield,
  CheckCircle
} from 'lucide-react';

import { motion, AnimatePresence } from 'framer-motion';

import {
  confirmDelete,
  showSuccess,
  showError
} from '../utils/alerts';

const formularioInicial = {
  id_rol: '',
  nombre: '',
  apellidos: '',
  correo: '',
  password: '',
  matricula: '',
  activo: true
};

// Convierte los errores de FastAPI en mensajes legibles.
const obtenerMensajeError = (error) => {
  const respuesta = error.response?.data;

  if (!respuesta) {
    return error.message || 'No fue posible conectar con el servidor.';
  }

  const detalle = respuesta.detail;

  if (typeof detalle === 'string') {
    return detalle;
  }

  if (Array.isArray(detalle)) {
    return detalle.map((item) => {
      const campo = Array.isArray(item.loc)
        ? item.loc.filter((parte) => parte !== 'body').join('.')
        : 'Campo';

      return `${campo}: ${item.msg || 'Dato inválido'}`;
    }).join('\n');
  }

  if (detalle && typeof detalle === 'object') {
    return JSON.stringify(detalle);
  }

  return respuesta.message || respuesta.error || 'Error al procesar la solicitud.';
};

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [formData, setFormData] = useState(formularioInicial);

  // ==========================================
  // CARGAR USUARIOS
  // ==========================================

  const fetchUsuarios = async (terminoBusqueda = '') => {
    setLoading(true);

    try {
      const termino = terminoBusqueda.trim();

      const url = termino
        ? `/usuarios/?buscar=${encodeURIComponent(termino)}`
        : '/usuarios/';

      const res = await api.get(url);

      const datos = Array.isArray(res.data)
        ? res.data
        : res.data?.results || res.data?.data || [];

      setUsuarios(datos);

    } catch (error) {
      console.error('ERROR AL CARGAR USUARIOS:', {
        status: error.response?.status,
        respuesta: error.response?.data,
        mensaje: error.message
      });

      showError(
        'Error al cargar usuarios',
        obtenerMensajeError(error)
      );

      setUsuarios([]);

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // BUSCADOR
  // ==========================================

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchUsuarios(buscar);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [buscar]);

  // ==========================================
  // ACTUALIZAR FORMULARIO
  // ==========================================

  const actualizarCampo = (campo, valor) => {
    setFormData((prev) => ({
      ...prev,
      [campo]: valor
    }));
  };

  // ==========================================
  // ABRIR NUEVO USUARIO
  // ==========================================

  const abrirNuevoUsuario = () => {
    setEditingId(null);
    setFormData({ ...formularioInicial });
    setIsModalOpen(true);
  };

  // ==========================================
  // CERRAR MODAL
  // ==========================================

  const cerrarModal = () => {
    if (guardando) return;

    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ ...formularioInicial });
  };

  // ==========================================
  // CREAR O ACTUALIZAR USUARIO
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (guardando) return;

    const nombre = formData.nombre.trim();
    const apellidos = formData.apellidos.trim();
    const correo = formData.correo.trim().toLowerCase();
    const password = formData.password;

    // Validar rol.
    const idRol = Number(formData.id_rol);

    if (!formData.id_rol || !Number.isInteger(idRol) || idRol <= 0) {
      showError('Validación', 'Debes ingresar un ID de rol válido.');
      return;
    }

    // Validar nombre y apellidos.
    if (!nombre || !apellidos) {
      showError(
        'Validación',
        'Debes ingresar el nombre y los apellidos.'
      );
      return;
    }

    // Validar correo.
    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      showError(
        'Validación',
        'Ingresa un correo electrónico válido.'
      );
      return;
    }

    // Validar contraseña al crear.
    if (!editingId && !password.trim()) {
      showError(
        'Validación',
        'Debes ingresar una contraseña para el nuevo usuario.'
      );
      return;
    }

    // Preparar datos.
    const data = {
      id_rol: idRol,
      nombre,
      apellidos,
      correo,
      matricula: formData.matricula.trim() || null,
      activo: Boolean(formData.activo)
    };

    // No enviar contraseña vacía al editar.
    if (password.trim()) {
      data.password = password;
    }

    console.log('DATOS ENVIADOS A USUARIOS:', data);

    setGuardando(true);

    try {
      if (editingId) {
        await api.put(`/usuarios/${editingId}`, data);
      } else {
        await api.post('/usuarios/', data);
      }

      setIsModalOpen(false);
      setEditingId(null);
      setFormData({ ...formularioInicial });

      await fetchUsuarios(buscar);

      showSuccess(
        editingId
          ? 'Usuario actualizado correctamente'
          : 'Usuario creado correctamente'
      );

    } catch (error) {
      console.error('ERROR COMPLETO AL GUARDAR:', error);

      console.error('STATUS:', error.response?.status);

      console.error(
        'RESPUESTA DEL BACKEND:',
        error.response?.data
      );

      console.error(
        'DATOS ENVIADOS:',
        data
      );

      showError(
        'Error al guardar usuario',
        obtenerMensajeError(error)
      );

    } finally {
      setGuardando(false);
    }
  };

  // ==========================================
  // EDITAR USUARIO
  // ==========================================

  const handleEdit = (usuario) => {
    setFormData({
      id_rol: usuario.id_rol ?? '',
      nombre: usuario.nombre ?? '',
      apellidos: usuario.apellidos ?? '',
      correo: usuario.correo ?? '',
      password: '',
      matricula: usuario.matricula ?? '',
      activo: usuario.activo ?? true
    });

    setEditingId(usuario.id_usuario);
    setIsModalOpen(true);
  };

  // ==========================================
  // ELIMINAR USUARIO
  // ==========================================

  const handleDelete = async (id) => {
    const confirmado = await confirmDelete();

    if (!confirmado) return;

    try {
      await api.delete(`/usuarios/${id}`);

      await fetchUsuarios(buscar);

      showSuccess('Usuario eliminado correctamente');

    } catch (error) {
      console.error('ERROR AL ELIMINAR:', {
        status: error.response?.status,
        respuesta: error.response?.data,
        mensaje: error.message
      });

      showError(
        'No se puede eliminar',
        obtenerMensajeError(error)
      );
    }
  };

  // ==========================================
  // COLUMNAS
  // ==========================================

  const columns = [
    {
      header: 'ID',
      accessor: 'id_usuario'
    },
    {
      header: 'Nombre Completo',
      render: (row) =>
        `${row.nombre || ''} ${row.apellidos || ''}`.trim()
    },
    {
      header: 'Correo',
      accessor: 'correo'
    },
    {
      header: 'Matrícula',
      accessor: 'matricula',
      render: (row) => row.matricula || '-'
    },
    {
      header: 'ID Rol',
      accessor: 'id_rol'
    },
    {
      header: 'Estado',
      accessor: 'activo',
      render: (row) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium border ${
            row.activo
              ? 'bg-green-500/10 text-green-400 border-green-500/20'
              : 'bg-red-500/10 text-red-400 border-red-500/20'
          }`}
        >
          {row.activo ? 'Activo' : 'Inactivo'}
        </span>
      )
    },
    {
      header: 'Acciones',
      render: (row) => (
        <div className="flex gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.15, rotate: 5 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => handleEdit(row)}
            className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20"
            title="Editar usuario"
          >
            <Edit2 size={16} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.15, rotate: -5 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => handleDelete(row.id_usuario)}
            className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20"
            title="Eliminar usuario"
          >
            <Trash2 size={16} />
          </motion.button>
        </div>
      )
    }
  ];

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <Layout>
      <header className="flex justify-between items-center mb-8 relative z-20 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight drop-shadow-md">
            Gestión de Usuarios
          </h1>

          <p className="text-[#a3a3a3] mt-1 text-sm font-light">
            Administra alumnos, docentes y administradores.
          </p>
        </div>

        <div className="flex gap-4 flex-wrap">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]"
              size={18}
            />

            <input
              type="text"
              placeholder="Buscar por nombre o correo..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              className="bg-white/[0.03] border border-white/[0.1] rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-[#737373] text-sm focus:outline-none focus:border-white/30 shadow-inner w-64"
            />
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={abrirNuevoUsuario}
            className="flex items-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white px-6 py-2.5 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.4)] font-medium"
          >
            <motion.div
              whileHover={{
                rotate: 180,
                transition: { duration: 0.3 }
              }}
            >
              <Plus size={18} />
            </motion.div>

            Nuevo Usuario
          </motion.button>
        </div>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <DataTable
          columns={columns}
          data={usuarios}
          loading={loading}
        />
      </motion.div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
                opacity: 0
              }}
              animate={{
                scale: 1,
                y: 0,
                opacity: 1
              }}
              exit={{
                scale: 0.9,
                y: 30,
                opacity: 0
              }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 25
              }}
              className="relative bg-[#151922] border border-white/20 p-8 rounded-[2rem] w-full max-w-md shadow-[0_8px_32px_0_rgba(0,0,0,0.8)] max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <UserPlus className="text-[#3b82f6]" />
                  {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
                </h2>

                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  onClick={cerrarModal}
                  disabled={guardando}
                  className="text-[#737373] hover:text-white transition"
                >
                  <X size={24} />
                </motion.button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] mb-2">
                      <Shield size={14} className="text-[#3b82f6]" />
                      ID Rol
                    </label>

                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.id_rol}
                      onChange={(e) =>
                        actualizarCampo('id_rol', e.target.value)
                      }
                      className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                      placeholder="Ej. 1"
                    />
                  </div>

                  <div className="flex-1">
                    <label className="block text-[13px] font-medium text-[#d4d4d4] mb-2">
                      Matrícula
                    </label>

                    <input
                      type="text"
                      value={formData.matricula}
                      onChange={(e) =>
                        actualizarCampo('matricula', e.target.value)
                      }
                      className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                      placeholder="Opcional"
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-[13px] font-medium text-[#d4d4d4] mb-2">
                      Nombre(s)
                    </label>

                    <input
                      type="text"
                      required
                      value={formData.nombre}
                      onChange={(e) =>
                        actualizarCampo('nombre', e.target.value)
                      }
                      className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                      placeholder="Nombre"
                    />
                  </div>

                  <div className="flex-1">
                    <label className="block text-[13px] font-medium text-[#d4d4d4] mb-2">
                      Apellidos
                    </label>

                    <input
                      type="text"
                      required
                      value={formData.apellidos}
                      onChange={(e) =>
                        actualizarCampo('apellidos', e.target.value)
                      }
                      className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                      placeholder="Apellidos"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] mb-2">
                    <Mail size={14} className="text-[#3b82f6]" />
                    Correo Electrónico
                  </label>

                  <input
                    type="email"
                    required
                    value={formData.correo}
                    onChange={(e) =>
                      actualizarCampo('correo', e.target.value)
                    }
                    className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                    placeholder="correo@ejemplo.com"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#d4d4d4] mb-2">
                    Contraseña
                  </label>

                  <input
                    type="password"
                    required={!editingId}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) =>
                      actualizarCampo('password', e.target.value)
                    }
                    className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-blue-500"
                    placeholder={
                      editingId
                        ? 'Vacío para conservar la contraseña'
                        : 'Ingresa una contraseña'
                    }
                  />

                  {editingId && (
                    <p className="text-xs text-[#a3a3a3] mt-2">
                      Si no escribes una contraseña nueva, se conservará la actual.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 bg-white/[0.03] p-3 rounded-xl border border-white/[0.1]">
                  <input
                    type="checkbox"
                    checked={formData.activo}
                    onChange={(e) =>
                      actualizarCampo('activo', e.target.checked)
                    }
                    className="w-5 h-5 accent-[#3b82f6] cursor-pointer"
                  />

                  <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] cursor-pointer">
                    <CheckCircle
                      size={16}
                      className={
                        formData.activo
                          ? 'text-green-400'
                          : 'text-gray-500'
                      }
                    />
                    Usuario Activo
                  </label>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={guardando}
                  className="w-full flex items-center justify-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white font-medium py-3.5 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.4)] mt-6"
                >
                  {guardando
                    ? 'Guardando...'
                    : editingId
                      ? 'Actualizar Usuario'
                      : 'Guardar Usuario'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
