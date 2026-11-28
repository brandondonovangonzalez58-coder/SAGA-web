import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { QrCode, Users, BookOpen, GraduationCap, User, X, Eye, Clock, Ban, Play, CalendarDays, Link as LinkIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Layout from "../components/Layout";
import api from "../api/axios";

export default function GenerarQR() {
  const [carreras, setCarreras] = useState([]);
  const [gruposReales, setGruposReales] = useState([]);
  const [asignacionesReales, setAsignacionesReales] = useState([]);

  const [formulario, setFormulario] = useState({
    id_carrera: "",
    id_grupo: "",
    id_materia: "",
    id_docente: "",
    fecha: new Date().toISOString().slice(0, 10),
    hora_inicio: "",
    hora_fin: "",
  });

  const [historial, setHistorial] = useState([]);
  const [qrActivo, setQrActivo] = useState(null);

  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const cargarDatosReales = async () => {
      // Cargamos cada endpoint por separado para saber cuál falla sin romper todo
      try {
        const resCarreras = await api.get("/carreras/");
        setCarreras(resCarreras.data);
      } catch (error) {
        console.error("Error en /carreras/:", error);
      }

      try {
        const resGrupos = await api.get("/grupos/");
        setGruposReales(resGrupos.data);
      } catch (error) {
        console.error("Error en /grupos/:", error);
      }

      try {
        const resAsignaciones = await api.get("/grupo-materias/detalladas");
        setAsignacionesReales(resAsignaciones.data);
        console.log("Asignaciones detalladas:", resAsignaciones.data);
      } catch (error) {
        console.error("Error en /grupo-materias/detalladas:", error);
        console.error("Detalle del backend:", error.response?.data);
      }
    };
    cargarDatosReales();
  }, []);

  const sameId = (a, b) =>
    a !== null && a !== undefined && b !== null && b !== undefined &&
    String(a) === String(b);

  const getNombreDocente = (a) => {
    return a.nombre_docente || a.docente_nombre || a.nombre || "Sin docente asignado";
  };

  const getIdDocente = (a) => {
    return a.id_docente ?? a.id_usuario_docente ?? a.id_docente_grupo ?? "";
  };

  const actualizarCampo = (e) => {
    const { name, value } = e.target;

    if (name === "id_carrera") {
      setFormulario((prev) => ({
        ...prev, id_carrera: value, id_grupo: "", id_materia: "", id_docente: "",
      }));
      return;
    }

    if (name === "id_grupo") {
      setFormulario((prev) => ({
        ...prev, id_grupo: value, id_materia: "", id_docente: "",
      }));
      return;
    }

    if (name === "id_materia") {
      const asig = asignacionesReales.find(
        (a) => sameId(a.id_grupo, formulario.id_grupo) && sameId(a.id_materia, value)
      );

      setFormulario((prev) => ({
        ...prev,
        id_materia: value,
        id_docente: asig ? getIdDocente(asig) : "",
      }));
      return;
    }

    setFormulario((prev) => ({ ...prev, [name]: value }));
  };

  const gruposFiltrados = gruposReales.filter(
    (g) => !formulario.id_carrera || sameId(g.id_carrera, formulario.id_carrera)
  );

  const asignacionesFiltradas = asignacionesReales.filter(
    (a) => !formulario.id_grupo || sameId(a.id_grupo, formulario.id_grupo)
  );

  const docentesDisponibles = asignacionesFiltradas
    .filter((a) => sameId(a.id_materia, formulario.id_materia))
    .filter((a, idx, arr) => {
      const key = getIdDocente(a) || getNombreDocente(a);
      return idx === arr.findIndex((x) => String(getIdDocente(x) || getNombreDocente(x)) === String(key));
    });

  const generarQR = async (e) => {
    e.preventDefault();

    if (!formulario.id_carrera || !formulario.id_grupo || !formulario.id_materia) {
      alert("Por favor, selecciona la Carrera, el Grupo y la Materia.");
      return;
    }

    const asignacionReal = asignacionesFiltradas.find((a) =>
      sameId(a.id_materia, formulario.id_materia)
    );

    if (!asignacionReal) {
      alert("No existe una asignación para esta combinación. Ve a 'Asignaciones' y créala.");
      return;
    }

    try {
      const res = await api.post("/asistencias/qr/generar", {
        id_asignacion: asignacionReal.id_grupo_materia,
        id_administrador: 1,
        duracion_minutos: 15,
      });

      const tiempoExpiracion = Date.now() + 15 * 60 * 1000;

      const nuevoQR = {
        id_unico: Date.now(),
        token_qr: res.data.token_qr,
        expiracion_timestamp: tiempoExpiracion,
        activo: true,
        id_sesion_original: asignacionReal.id_grupo_materia,
        datos_clase: {
          carrera: carreras.find((c) => sameId(c.id_carrera, formulario.id_carrera))?.nombre,
          grupo: gruposReales.find((g) => sameId(g.id_grupo, formulario.id_grupo))?.nombre || formulario.id_grupo,
          materia: asignacionReal.nombre_materia,
          docente: getNombreDocente(asignacionReal),
          fecha: formulario.fecha,
          hora: `${formulario.hora_inicio || "--:--"} - ${formulario.hora_fin || "--:--"}`,
        },
      };

      setHistorial([nuevoQR, ...historial]);
      setQrActivo(nuevoQR);

      setFormulario({
        id_carrera: "", id_grupo: "", id_materia: "", id_docente: "",
        fecha: new Date().toISOString().slice(0, 10), hora_inicio: "", hora_fin: "",
      });
    } catch (error) {
      console.error(error.response);
      const msj = error.response?.data?.detail;
      alert(`Error al generar QR: ${typeof msj === "string" ? msj : "Error en el servidor"}`);
    }
  };

  const desconectarQR = (id_unico) => {
    setHistorial((prev) =>
      prev.map((item) => item.id_unico === id_unico ? { ...item, activo: false } : item)
    );
    if (qrActivo && qrActivo.id_unico === id_unico) {
      setQrActivo({ ...qrActivo, activo: false });
    }
  };

  const reactivarQR = async (item) => {
    try {
      const res = await api.post("/asistencias/qr/generar", {
        id_asignacion: item.id_sesion_original,
        id_administrador: 1,
        duracion_minutos: 15,
      });

      const tiempoExpiracion = Date.now() + 15 * 60 * 1000;

      const qrReactivado = {
        ...item,
        token_qr: res.data.token_qr,
        expiracion_timestamp: tiempoExpiracion,
        activo: true,
      };

      setHistorial((prev) =>
        prev.map((q) => (q.id_unico === item.id_unico ? qrReactivado : q))
      );
      setQrActivo(qrReactivado);
    } catch (error) {
      console.error(error.response);
      const msj = error.response?.data?.detail;
      alert(`Error al reactivar: ${typeof msj === "string" ? msj : "Revisa la consola"}`);
    }
  };

  const calcularTiempoRestante = (item) => {
    if (!item.activo) return 0;
    return Math.max(0, Math.floor((item.expiracion_timestamp - Date.now()) / 1000));
  };

  const urlWeb = (token) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/asistencia-alumno?token=${encodeURIComponent(token)}`;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#0b0b14] p-6 text-white">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Generación de códigos QR</h1>
          <p className="mt-2 text-gray-400">
            Filtra la clase y genera el pase de lista para los alumnos.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-2xl border border-white/10 bg-white/[0.04] p-6"
        >
          <h2 className="text-xl font-semibold mb-6">Configuración de la Clase</h2>
          <form onSubmit={generarQR} className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <GraduationCap size={16} /> Carrera
              </label>
              <select
                name="id_carrera"
                value={formulario.id_carrera}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 outline-none focus:border-purple-500"
              >
                <option value="">Seleccionar</option>
                {carreras.map((c) => (
                  <option key={c.id_carrera} value={c.id_carrera}>{c.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Users size={16} /> Grupo
              </label>
              <select
                name="id_grupo"
                value={formulario.id_grupo}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 outline-none focus:border-purple-500"
                disabled={!formulario.id_carrera}
              >
                <option value="">Seleccionar</option>
                {gruposFiltrados.map((g) => (
                  <option key={g.id_grupo} value={g.id_grupo}>{g.nombre || g.clave}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <BookOpen size={16} /> Materia
              </label>
              <select
                name="id_materia"
                value={formulario.id_materia}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 outline-none focus:border-purple-500"
                disabled={!formulario.id_grupo}
              >
                <option value="">Seleccionar</option>
                {asignacionesFiltradas.map((a) => (
                  <option key={a.id_grupo_materia ?? a.id_materia} value={a.id_materia}>
                    {a.nombre_materia}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <User size={16} /> Docente
              </label>
              <select
                name="id_docente"
                value={formulario.id_docente}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 outline-none focus:border-purple-500"
                disabled={!formulario.id_materia}
              >
                <option value="">Seleccionar</option>
                {docentesDisponibles.length === 0 ? (
                  <option value="" disabled>Sin docentes para esta materia</option>
                ) : (
                  docentesDisponibles.map((a) => (
                    <option key={a.id_grupo_materia ?? getIdDocente(a)} value={getIdDocente(a)}>
                      {getNombreDocente(a)}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <CalendarDays size={16} /> Fecha
              </label>
              <input
                type="date"
                name="fecha"
                value={formulario.fecha}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Clock size={16} /> Hora Inicio
              </label>
              <input
                type="time"
                name="hora_inicio"
                value={formulario.hora_inicio}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-400">
                <Clock size={16} /> Hora Fin
              </label>
              <input
                type="time"
                name="hora_fin"
                value={formulario.hora_fin}
                onChange={actualizarCampo}
                className="w-full rounded-xl border border-white/10 bg-[#171725] p-3 text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="col-span-full flex justify-end mt-4">
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-700 transition"
              >
                <QrCode size={20} /> Generar Código QR
              </button>
            </div>
          </form>
        </motion.div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Historial de Códigos QR</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className="border-b border-white/10 text-gray-400 text-sm">
                  <th className="py-3 px-4">Carrera</th>
                  <th className="py-3 px-4">Grupo</th>
                  <th className="py-3 px-4">Materia</th>
                  <th className="py-3 px-4">Docente</th>
                  <th className="py-3 px-4">Fecha / Hora</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {historial.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-10 text-gray-500">
                      No hay códigos QR generados en esta sesión.
                    </td>
                  </tr>
                ) : (
                  historial.map((item) => {
                    const segundosRestantes = calcularTiempoRestante(item);
                    const activo = item.activo && segundosRestantes > 0;
                    const min = Math.floor(segundosRestantes / 60);
                    const seg = segundosRestantes % 60;

                    return (
                      <tr key={item.id_unico} className="border-b border-white/5 hover:bg-white/[0.02]">
                        <td className="py-4 px-4 text-sm text-white">{item.datos_clase.carrera}</td>
                        <td className="py-4 px-4 text-sm text-white">{item.datos_clase.grupo}</td>
                        <td className="py-4 px-4 text-sm text-white">{item.datos_clase.materia}</td>
                        <td className="py-4 px-4 text-sm text-gray-400">{item.datos_clase.docente}</td>
                        <td className="py-4 px-4 text-sm text-gray-400">
                          {item.datos_clase.fecha} <br />
                          <span className="text-xs">{item.datos_clase.hora}</span>
                        </td>
                        <td className="py-4 px-4">
                          {!item.activo ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-500/10 text-gray-400 text-xs font-semibold">
                              <Ban size={12} /> Desconectado
                            </span>
                          ) : activo ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                              <Clock size={12} /> {min}:{seg < 10 ? `0${seg}` : seg}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded bg-red-500/10 text-red-400 text-xs font-semibold">
                              Expirado
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center flex justify-center gap-2">
                          <button
                            onClick={() => setQrActivo(item)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-600/20 text-purple-300 hover:bg-purple-600/40 rounded-lg text-sm transition"
                          >
                            <Eye size={16} /> Ver
                          </button>
                          {(!activo || !item.activo) && (
                            <button
                              onClick={() => reactivarQR(item)}
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/40 rounded-lg text-sm transition"
                            >
                              <Play size={16} /> Reactivar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {qrActivo &&
          (() => {
            const segundosRestantes = calcularTiempoRestante(qrActivo);
            const activo = qrActivo.activo && segundosRestantes > 0;
            const min = Math.floor(segundosRestantes / 60);
            const seg = segundosRestantes % 60;

            return (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                <div className="bg-white p-8 rounded-3xl flex flex-col items-center relative text-black shadow-2xl w-[90%] max-w-md">
                  <button
                    onClick={() => setQrActivo(null)}
                    className="absolute top-4 right-4 text-gray-500 hover:text-red-500"
                  >
                    <X size={24} />
                  </button>
                  <h2 className="text-2xl font-bold mb-2">Pase de Lista QR</h2>
                  <p className="text-sm text-gray-500 mb-1">
                    {qrActivo.datos_clase.materia} - {qrActivo.datos_clase.grupo}
                  </p>
                  <p className="text-xs text-gray-400 mb-4">
                    {qrActivo.datos_clase.fecha} | {qrActivo.datos_clase.hora}
                  </p>

                  {activo ? (
                    <>
                      <p className="text-red-500 font-bold mb-6">
                        Expira en: {min}:{seg < 10 ? `0${seg}` : seg}
                      </p>

                      <div className="p-4 bg-white border-4 border-purple-600 rounded-xl">
                        <QRCodeSVG value={urlWeb(qrActivo.token_qr)} size={250} />
                      </div>

                      <p className="mt-6 font-semibold text-gray-700 text-center">
                        Escanea para registrar asistencia
                      </p>

                      <a
                        href={urlWeb(qrActivo.token_qr)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 bg-blue-500 text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-600 transition w-full text-center text-sm flex justify-center items-center gap-2"
                      >
                        <LinkIcon size={16} /> Abrir enlace
                      </a>

                      <button
                        onClick={() => desconectarQR(qrActivo.id_unico)}
                        className="mt-3 bg-red-500 text-white px-6 py-2 rounded-xl font-bold hover:bg-red-600 transition w-full"
                      >
                        Desconectar QR
                      </button>
                    </>
                  ) : (
                    <div className="py-10 flex flex-col items-center w-full">
                      <p className="text-red-500 font-bold text-lg mb-2">
                        {qrActivo.activo ? "Código Expirado" : "Código Desconectado"}
                      </p>
                      <p className="text-gray-500 text-center text-sm mb-6">
                        {qrActivo.activo ? "Este código ya no es válido." : "El administrador ha desconectado este código."}
                      </p>

                      <button
                        onClick={() => reactivarQR(qrActivo)}
                        className="mb-3 bg-emerald-500 text-white px-6 py-2 rounded-xl font-bold hover:bg-emerald-600 transition w-full flex justify-center items-center gap-2"
                      >
                        <Play size={18} /> Reactivar (15 min más)
                      </button>

                      <button
                        onClick={() => setQrActivo(null)}
                        className="bg-gray-200 text-gray-700 px-6 py-2 rounded-xl font-bold hover:bg-gray-300 transition w-full"
                      >
                        Cerrar Ventana
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </div>
    </Layout>
  );
}