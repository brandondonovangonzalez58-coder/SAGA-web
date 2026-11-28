import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import api from '../api/axios';
import { Plus, X, Edit2, Trash2, Search, Library, BookOpen, Hash, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { confirmDelete, showSuccess, showError } from '../utils/alerts';

export default function Carreras() {
  const [carreras, setCarreras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Estado del formulario
  const [formData, setFormData] = useState({ 
    nombre: '', 
    siglas: '', 
    activa: true 
  });

  const fetchCarreras = async (terminoBusqueda = '') => {
    setLoading(true);
    try {
      const url = terminoBusqueda ? `/carreras/?buscar=${terminoBusqueda}` : '/carreras/';
      const res = await api.get(url);
      setCarreras(res.data);
    } catch (error) {
      console.error("Error al cargar carreras", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    const timeoutId = setTimeout(() => fetchCarreras(buscar), 500);
    return () => clearTimeout(timeoutId);
  }, [buscar]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Si las siglas están vacías, enviamos null para evitar conflictos en la BD
      const data = { 
        nombre: formData.nombre, 
        siglas: formData.siglas.trim() === '' ? null : formData.siglas, 
        activa: formData.activa 
      };
      
      if (editingId) {
        await api.put(`/carreras/${editingId}`, data);
      } else {
        await api.post('/carreras/', data);
      }
      
      setIsModalOpen(false);
      setFormData({ nombre: '', siglas: '', activa: true });
      setEditingId(null);
      fetchCarreras(buscar);
      
      showSuccess(editingId ? 'Carrera actualizada' : 'Carrera creada correctamente');
    } catch (error) {
      showError("Error al guardar", error.response?.data?.detail || "Revisa los datos ingresados.");
    }
  };

  const handleDelete = async (id) => {
    const isConfirmed = await confirmDelete();
    if (isConfirmed) {
      try {
        await api.delete(`/carreras/${id}`);
        fetchCarreras(buscar);
        showSuccess('Carrera eliminada');
      } catch (error) {
        showError("No se puede eliminar", error.response?.data?.detail || "La carrera tiene grupos asignados.");
      }
    }
  };

  const handleEdit = (carrera) => {
    setFormData({ 
      nombre: carrera.nombre, 
      siglas: carrera.siglas || '', 
      activa: carrera.activa 
    });
    setEditingId(carrera.id_carrera);
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setFormData({ nombre: '', siglas: '', activa: true });
    setEditingId(null);
  };

  // COLUMNAS DE LA TABLA
  const columns = [
    { header: 'ID', accessor: 'id_carrera' },
    { header: 'Nombre de la Carrera', accessor: 'nombre' },
    { header: 'Siglas', accessor: 'siglas', render: (r) => r.siglas || '-' },
    { 
      header: 'Estado', 
      accessor: 'activa',
      render: (row) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
          row.activa 
            ? 'bg-green-500/10 text-green-400 border-green-500/20' 
            : 'bg-red-500/10 text-red-400 border-red-500/20'
        }`}>
          {row.activa ? 'Activa' : 'Inactiva'}
        </span>
      )
    },
    { 
      header: 'Acciones', 
      render: (row) => (
        <div className="flex gap-2">
          <motion.button 
            whileHover={{ scale: 1.15, rotate: 5 }} 
            whileTap={{ scale: 0.9 }}
            onClick={() => handleEdit(row)} 
            className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20"
          >
            <Edit2 size={16} />
          </motion.button>
          
          <motion.button 
            whileHover={{ scale: 1.15, rotate: -5 }} 
            whileTap={{ scale: 0.9 }}
            onClick={() => handleDelete(row.id_carrera)} 
            className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20"
          >
            <Trash2 size={16} />
          </motion.button>
        </div>
      )
    }
  ];

  return (
    <Layout>
      {/* ENCABEZADO */}
      <header className="flex justify-between items-center mb-8 relative z-20">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight drop-shadow-md">Catálogo de Carreras</h1>
          <p className="text-[#a3a3a3] mt-1 text-sm font-light">Administra las carreras de la institución.</p>
        </div>
        
        <div className="flex gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" size={18} />
            <input 
              type="text" 
              placeholder="Buscar carrera..." 
              value={buscar} 
              onChange={(e) => setBuscar(e.target.value)}
              className="bg-white/[0.03] border border-white/[0.1] rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-[#737373] text-sm focus:outline-none focus:border-white/30 shadow-inner w-64"
            />
          </div>

          <motion.button 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.95 }}
            onClick={() => { resetForm(); setIsModalOpen(true); }} 
            className="flex items-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white px-6 py-2.5 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.4)] font-medium"
          >
            <motion.div whileHover={{ rotate: 180, transition: { duration: 0.3 } }}>
              <Plus size={18} />
            </motion.div>
            Nueva Carrera
          </motion.button>
        </div>
      </header>

      {/* TABLA */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <DataTable columns={columns} data={carreras} loading={loading} />
      </motion.div>

      {/* MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30, opacity: 0 }} 
              animate={{ scale: 1, y: 0, opacity: 1 }} 
              exit={{ scale: 0.9, y: 30, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="relative bg-white/[0.02] backdrop-blur-[30px] border border-white/20 p-8 rounded-[2.5rem] w-full max-w-md shadow-[0_8px_32px_0_rgba(0,0,0,0.8)]"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Library className="text-[#3b82f6]" />
                  {editingId ? 'Editar Carrera' : 'Nueva Carrera'}
                </h2>
                <motion.button 
                  whileHover={{ rotate: 90 }} 
                  onClick={() => setIsModalOpen(false)} 
                  className="text-[#737373] hover:text-white transition"
                >
                  <X size={24} />
                </motion.button>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] mb-2">
                    <BookOpen size={14} className="text-[#3b82f6]" /> Nombre de la Carrera
                  </label>
                  <input 
                    type="text" 
                    required 
                    value={formData.nombre} 
                    onChange={(e) => setFormData({...formData, nombre: e.target.value})} 
                    className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30 shadow-inner" 
                    placeholder="Ej. Ingeniería en Sistemas" 
                  />
                </div>
                
                <div>
                  <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] mb-2">
                    <Hash size={14} className="text-[#3b82f6]" /> Siglas
                  </label>
                  <input 
                    type="text" 
                    value={formData.siglas} 
                    onChange={(e) => setFormData({...formData, siglas: e.target.value})} 
                    className="w-full bg-white/[0.03] border border-white/[0.1] rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white/30 shadow-inner" 
                    placeholder="Ej. ISC" 
                  />
                </div>

                <div className="flex items-center gap-3 bg-white/[0.03] p-3 rounded-xl border border-white/[0.1]">
                  <input 
                    type="checkbox" 
                    checked={formData.activa} 
                    onChange={(e) => setFormData({...formData, activa: e.target.checked})} 
                    className="w-5 h-5 accent-[#3b82f6] cursor-pointer" 
                  />
                  <label className="flex items-center gap-2 text-[13px] font-medium text-[#d4d4d4] cursor-pointer">
                    <CheckCircle size={16} className={formData.activa ? "text-green-400" : "text-gray-500"} /> 
                    Carrera Activa
                  </label>
                </div>
                
                <motion.button 
                  whileHover={{ scale: 1.02 }} 
                  whileTap={{ scale: 0.98 }}
                  type="submit" 
                  className="w-full flex items-center justify-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white font-medium py-3.5 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.4)] mt-6"
                >
                  {editingId ? 'Actualizar Carrera' : 'Guardar Carrera'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}