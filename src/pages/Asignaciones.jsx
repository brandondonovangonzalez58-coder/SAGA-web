import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion'; // <-- Importamos AnimatePresence
import {
  Users, GraduationCap, BookOpen, Search,
  Save, CheckCircle, AlertCircle, Loader2,
  UserCheck, Layers, RefreshCw, X
} from 'lucide-react';

export default function Asignaciones() {
  const [docentes, setDocentes] = useState([]);
  const [carreras, setCarreras] = useState([]);
  const [grupos, setGrupos] = useState([]);

  const [docenteSeleccionado, setDocenteSeleccionado] = useState(null);
  const [carrerasSeleccionadas, setCarrerasSeleccionadas] = useState([]);
  const [gruposSeleccionados, setGruposSeleccionados] = useState([]);

  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  
  // Estado para el Modal
  const [modalData, setModalData] = useState(null); 

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resDocentes, resCarreras, resGrupos] = await Promise.all([
        api.get('/docentes/'), 
        api.get('/carreras/'),
        api.get('/grupos/')
      ]);

      setDocentes(resDocentes.data);
      setCarreras(resCarreras.data);
      setGrupos(resGrupos.data);

    } catch (error) {
      console.error(error);
      mostrarMensaje('error', 'No se pudieron cargar los datos.');
    } finally {
      setLoading(false);
    }
  };

  // Función para mostrar el modal
  const mostrarMensaje = (tipo, texto) => {
    setModalData({ tipo, texto });
  };

  const alternarSeleccion = (id, lista, setLista) => {
    setLista(actual =>
      actual.includes(id)
        ? actual.filter(item => item !== id)
        : [...actual, id]
    );
  };

  const seleccionarDocente = (docente) => {
    setDocenteSeleccionado(docente);
    setCarrerasSeleccionadas([]);
    setGruposSeleccionados([]);
    setModalData(null);
  };

  // ==========================================
  // GUARDAR ASIGNACIONES
  // ==========================================
  const guardarAsignaciones = async () => {
    if (!docenteSeleccionado) {
      mostrarMensaje('error', 'Selecciona un docente.');
      return;
    }

    const idUsuarioDocente = docenteSeleccionado.id_usuario;

    if (!idUsuarioDocente) {
      mostrarMensaje('error', 'El docente no tiene un ID de usuario válido.');
      return;
    }

    if (carrerasSeleccionadas.length === 0 && gruposSeleccionados.length === 0) {
      mostrarMensaje('error', 'Selecciona al menos una asignación.');
      return;
    }

    setGuardando(true);
    setModalData(null);

    let exitosos = 0;
    let fallidos = 0;

    try {
      // 1. Guardar carreras
      for (const idCarrera of carrerasSeleccionadas) {
        try {
          await api.post('/asignaciones/carrera', {
            id_docente: idUsuarioDocente,
            id_carrera: idCarrera
          });
          exitosos++;
        } catch (error) {
          fallidos++;
        }
      }

      // 2. Guardar grupos
      for (const idGrupo of gruposSeleccionados) {
        try {
          await api.post('/asignaciones/grupo', {
            id_docente: idUsuarioDocente,
            id_grupo: idGrupo
          });
          exitosos++;
        } catch (error) {
          fallidos++;
        }
      }

      // 3. Mostrar el modal con el resultado
      if (fallidos === 0) {
        mostrarMensaje('exito', `¡Se guardaron ${exitosos} asignaciones correctamente!`);
      } else if (exitosos > 0) {
        mostrarMensaje('error', `${exitosos} guardadas y ${fallidos} rechazadas (es posible que ya existieran).`);
      } else {
        mostrarMensaje('error', `No se pudo guardar ninguna asignación. Es posible que ya estuvieran registradas.`);
      }

      // 4. Limpiar checkboxes
      setCarrerasSeleccionadas([]);
      setGruposSeleccionados([]);

    } catch (error) {
      mostrarMensaje('error', 'Ocurrió un error inesperado al guardar las asignaciones.');
    } finally {
      setGuardando(false);
    }
  };

  const docentesFiltrados = docentes.filter(doc =>
    `${doc.nombre} ${doc.apellidos} ${doc.correo}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="animate-spin text-purple-400" size={38} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* MODAL DE MENSAJES FLOTANTE */}
        <AnimatePresence>
          {modalData && (
            <motion.div
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              className="fixed top-10 left-1/2 -translate-x-1/2 z-[100]"
            >
              <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-xl border ${
                modalData.tipo === 'exito'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-red-500/15 border-red-500/40 text-red-300'
              }`}>
                {modalData.tipo === 'exito' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
                <span className="font-semibold text-sm">{modalData.texto}</span>
                <button onClick={() => setModalData(null)} className="ml-4 opacity-70 hover:opacity-100">
                  <X size={18} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ENCABEZADO */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/[0.02] backdrop-blur-[30px] border border-purple-500/20 p-8 rounded-[2rem] shadow-[0_8px_32px_rgba(139,92,246,0.10)]"
        >
          <div className="flex flex-col md:flex-row justify-between gap-5 md:items-center">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-3 rounded-xl bg-purple-500/10">
                  <Users className="text-purple-400" size={26} />
                </div>
                <span className="text-purple-400 text-xs font-bold tracking-[0.2em] uppercase">
                  Administración académica
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white">Asignaciones docentes</h1>
              <p className="text-[#a3a3a3] mt-2 text-sm">
                Administra las carreras y grupos correspondientes a cada docente.
              </p>
            </div>

            <button
              onClick={cargarDatos}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/10 text-gray-300 hover:bg-white/10 transition"
            >
              <RefreshCw size={17} />
              Actualizar
            </button>
          </div>
        </motion.header>

        {/* ESTADÍSTICAS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            { titulo: 'Docentes registrados', valor: docentes.length, icon: Users },
            { titulo: 'Carreras disponibles', valor: carreras.length, icon: GraduationCap },
            { titulo: 'Grupos disponibles', valor: grupos.length, icon: BookOpen }
          ].map((item, i) => (
            <motion.div
              key={item.titulo}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[#a3a3a3] text-sm">{item.titulo}</p>
                  <h2 className="text-3xl font-bold text-white mt-2">{item.valor}</h2>
                </div>
                <item.icon size={30} className="text-purple-400" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* CONTENIDO PRINCIPAL */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* DOCENTES */}
          <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6">
            <div className="flex items-center gap-3 mb-5">
              <Users className="text-purple-400" />
              <h2 className="text-white font-bold text-lg">1. Seleccionar docente</h2>
            </div>

            <div className="relative mb-5">
              <Search className="absolute left-3 top-3 text-gray-500" size={18} />
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar docente..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {docentesFiltrados.map(doc => (
                <button
                  key={doc.id_usuario}
                  onClick={() => seleccionarDocente(doc)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    docenteSeleccionado?.id_usuario === doc.id_usuario
                      ? 'bg-purple-500/15 border-purple-500/60'
                      : 'bg-white/[0.02] border-white/10 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
                      <UserCheck className="text-purple-400" size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-white font-semibold truncate">
                        {doc.nombre} {doc.apellidos}
                      </p>
                      <p className="text-gray-500 text-xs truncate">
                        {doc.correo}
                      </p>
                    </div>
                  </div>
                </button>
              ))}

              {docentesFiltrados.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-8">
                  No se encontraron docentes.
                </p>
              )}
            </div>
          </section>

          {/* CARRERAS */}
          <section className={`bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 ${
            !docenteSeleccionado ? 'opacity-40' : ''
          }`}>
            <div className="flex items-center gap-3 mb-5">
              <GraduationCap className="text-purple-400" />
              <h2 className="text-white font-bold text-lg">2. Asignar carreras</h2>
            </div>

            <p className="text-gray-500 text-xs mb-5">
              Selecciona las carreras correspondientes.
            </p>

            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {carreras.map(car => {
                const activo = carrerasSeleccionadas.includes(car.id_carrera);
                return (
                  <button
                    key={car.id_carrera}
                    disabled={!docenteSeleccionado}
                    onClick={() => alternarSeleccion(car.id_carrera, carrerasSeleccionadas, setCarrerasSeleccionadas)}
                    className={`w-full flex justify-between items-center gap-2 p-4 rounded-xl border text-left transition ${
                      activo
                        ? 'bg-purple-500/15 border-purple-500/50'
                        : 'bg-white/[0.02] border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <span className="text-sm text-gray-200">{car.nombre}</span>
                    {activo ? (
                      <CheckCircle className="text-purple-400" size={19} />
                    ) : (
                      <span className="text-gray-500 text-lg">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* GRUPOS */}
          <section className={`bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 ${
            !docenteSeleccionado ? 'opacity-40' : ''
          }`}>
            <div className="flex items-center gap-3 mb-5">
              <Layers className="text-purple-400" />
              <h2 className="text-white font-bold text-lg">3. Asignar grupos</h2>
            </div>

            <p className="text-gray-500 text-xs mb-5">
              Selecciona los grupos del docente.
            </p>

            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {grupos.map(gru => {
                const activo = gruposSeleccionados.includes(gru.id_grupo);
                return (
                  <button
                    key={gru.id_grupo}
                    disabled={!docenteSeleccionado}
                    onClick={() => alternarSeleccion(gru.id_grupo, gruposSeleccionados, setGruposSeleccionados)}
                    className={`w-full flex justify-between items-center gap-2 p-4 rounded-xl border text-left transition ${
                      activo
                        ? 'bg-purple-500/15 border-purple-500/50'
                        : 'bg-white/[0.02] border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <div>
                      <p className="text-gray-200 text-sm font-semibold">Grupo {gru.nombre}</p>
                      <p className="text-gray-500 text-xs mt-1">Turno: {gru.turno || 'No especificado'}</p>
                    </div>
                    {activo ? (
                      <CheckCircle className="text-purple-400" size={19} />
                    ) : (
                      <span className="text-gray-500 text-lg">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* RESUMEN Y BOTÓN DE GUARDAR */}
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-purple-900/20 to-indigo-900/20 backdrop-blur-xl border border-purple-500/20 rounded-[2rem] p-6 md:p-8"
        >
          <div className="flex flex-col md:flex-row justify-between gap-6 md:items-center">
            <div>
              <h2 className="text-white font-bold text-xl mb-2">Resumen de asignación</h2>
              <p className="text-gray-400 text-sm">
                {docenteSeleccionado
                  ? `${docenteSeleccionado.nombre} ${docenteSeleccionado.apellidos}`
                  : 'No has seleccionado un docente.'}
              </p>

              <div className="flex flex-wrap gap-3 mt-4">
                <span className="text-xs bg-purple-500/15 text-purple-300 px-3 py-2 rounded-lg">
                  {carrerasSeleccionadas.length} carreras
                </span>
                <span className="text-xs bg-indigo-500/15 text-indigo-300 px-3 py-2 rounded-lg">
                  {gruposSeleccionados.length} grupos
                </span>
              </div>
            </div>

            <button
              onClick={guardarAsignaciones}
              disabled={
                !docenteSeleccionado ||
                guardando ||
                (carrerasSeleccionadas.length === 0 && gruposSeleccionados.length === 0)
              }
              className="flex items-center justify-center gap-3 px-8 py-4 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-purple-900/30 transition"
            >
              {guardando ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <Save size={20} />
              )}
              {guardando ? 'Guardando...' : 'Guardar asignaciones'}
            </button>
          </div>
        </motion.section>
      </div>
    </Layout>
  );
}