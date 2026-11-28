import { useState, useEffect, useMemo, useRef } from 'react';
import Layout from '../components/Layout';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

import {
  FileSpreadsheet, ClipboardList, Users, CheckCircle, XCircle,
  Search, RefreshCw, Filter, GraduationCap,
  Loader2, AlertCircle, FileText, FileDown, TrendingUp, BarChart3
} from 'lucide-react';

export default function Reportes() {
  const usuario = useAuthStore((s) => s.usuario);

  const [asistencias, setAsistencias] = useState([]);
  const [alumnos, setAlumnos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [carreras, setCarreras] = useState([]);
  const [sesiones, setSesiones] = useState([]);
  const [grupoMaterias, setGrupoMaterias] = useState([]);
  const [materias, setMaterias] = useState([]); // <-- NUEVO: Para cruzar la materia

  // Estados de filtros
  const [carreraSeleccionada, setCarreraSeleccionada] = useState('');
  const [grupoSeleccionado, setGrupoSeleccionado] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [loading, setLoading] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState('exito'); // 'exito' | 'error'

  // Referencia para capturar la gráfica
  const chartRef = useRef(null);

  // Auto-ocultar el mensaje después de 3 segundos
  useEffect(() => {
    if (!mensaje) return;
    const timer = setTimeout(() => setMensaje(''), 3000);
    return () => clearTimeout(timer);
  }, [mensaje]);

  const mostrarMensaje = (texto, tipo = 'exito') => {
    setTipoMensaje(tipo);
    setMensaje(texto);
  };

  const cargarDatos = async () => {
    setLoading(true);
    setMensaje('');

    try {
      const [resAsistencias, resAlumnos, resGrupos, resCarreras, resSesiones, resMaterias] = await Promise.all([
        api.get('/asistencias/'),
        api.get('/estudiantes/'),
        api.get('/grupos/'),
        api.get('/carreras/'),
        api.get('/sesiones/'),
        api.get('/materias/') // <-- Cargamos las materias
      ]);

      setAsistencias(resAsistencias.data);
      setAlumnos(resAlumnos.data);
      setGrupos(resGrupos.data);
      setCarreras(resCarreras.data);
      setSesiones(resSesiones.data);
      setMaterias(resMaterias.data);

      try {
        const resGrupoMaterias = await api.get('/grupo-materias/');
        setGrupoMaterias(resGrupoMaterias.data);
      } catch (error) {
        console.warn("No se pudo cargar la tabla intermedia grupo-materias.");
      }

    } catch (error) {
      console.error('Error cargando reportes:', error);
      mostrarMensaje('No se pudieron cargar los datos. Revisa la consola.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // --- CRUCE DE DATOS ---
  const asistenciasCruzadas = useMemo(() => {
    return asistencias.map((a) => {
      const infoSesion = sesiones.find(s => Number(s.id_sesion) === Number(a.id_sesion));

      let idGrupoReal = null;
      let idMateriaReal = null;
      
      if (infoSesion && grupoMaterias.length > 0) {
        const infoGM = grupoMaterias.find(gm => Number(gm.id_grupo_materia) === Number(infoSesion.id_grupo_materia));
        idGrupoReal = infoGM ? (infoGM.id_grupo || infoGM.grupo_id) : null;
        idMateriaReal = infoGM ? infoGM.id_materia : null;
      }

      if (!idGrupoReal && infoSesion) {
        idGrupoReal = infoSesion.id_grupo || infoSesion.grupo_id;
      }

      const infoAlumno = alumnos.find(al => Number(al.id_estudiante) === Number(a.id_estudiante));
      const infoGrupo = grupos.find(g => Number(g.id_grupo) === Number(idGrupoReal));
      const idCarreraReal = infoGrupo ? infoGrupo.id_carrera : null;
      const infoCarrera = carreras.find(c => Number(c.id_carrera) === Number(idCarreraReal));
      const infoMateria = materias.find(m => Number(m.id_materia) === Number(idMateriaReal));

      // Usamos 'u.apellidos' (así está en tu BD)
      let nombreCompleto = "Alumno no registrado";
      if (infoAlumno && infoAlumno.usuario) {
        const u = infoAlumno.usuario;
        nombreCompleto = u.nombre
          ? `${u.nombre} ${u.apellidos || ''}`.trim()
          : `Alumno ID: ${a.id_estudiante}`;
      }

      return {
        ...a,
        id_grupo_real: idGrupoReal,
        nombre_alumno: nombreCompleto,
        nombre_grupo: infoGrupo ? infoGrupo.nombre : 'Sin grupo',
        nombre_carrera: infoCarrera ? infoCarrera.nombre : 'Sin carrera',
        nombre_materia: infoMateria ? infoMateria.nombre : 'Sin materia',
        id_carrera_real: idCarreraReal,
        fecha_real: a.fecha_registro || a.fecha_asistencia || new Date().toISOString()
      };
    });
  }, [asistencias, alumnos, grupos, carreras, sesiones, grupoMaterias, materias]);

  const asistenciasFiltradas = useMemo(() => {
    return asistenciasCruzadas.filter((a) => {
      const coincideCarrera = !carreraSeleccionada || String(a.id_carrera_real) === String(carreraSeleccionada);
      const coincideGrupo = !grupoSeleccionado || String(a.id_grupo_real) === String(grupoSeleccionado);

      const fechaNormalizada = String(a.fecha_real).substring(0, 10);
      const coincideInicio = !fechaInicio || fechaNormalizada >= fechaInicio;
      const coincideFin = !fechaFin || fechaNormalizada <= fechaFin;

      const coincideBusqueda = !busqueda || a.nombre_alumno.toLowerCase().includes(busqueda.toLowerCase());

      return coincideCarrera && coincideGrupo && coincideInicio && coincideFin && coincideBusqueda;
    });
  }, [asistenciasCruzadas, carreraSeleccionada, grupoSeleccionado, fechaInicio, fechaFin, busqueda]);

  const total = asistenciasFiltradas.length;
  const presentes = asistenciasFiltradas.filter(a => String(a.estado).toLowerCase() === 'presente' || String(a.estado).toLowerCase() === 'retardo').length;
  const faltas = asistenciasFiltradas.filter(a => String(a.estado).toLowerCase() === 'falta').length;

  const hayFiltrosActivos = carreraSeleccionada || grupoSeleccionado || fechaInicio || fechaFin || busqueda;

  // --- DATOS PARA LA GRÁFICA ---
  const datosGrafica = useMemo(() => {
    const conteo = {};
    asistenciasFiltradas.forEach(a => {
      const esPositivo = String(a.estado).toLowerCase() === 'presente' || String(a.estado).toLowerCase() === 'retardo';
      const llave = a.nombre_carrera || 'Sin carrera';

      if (!conteo[llave]) {
        conteo[llave] = { name: llave, asistencias: 0, faltas: 0 };
      }
      if (esPositivo) {
        conteo[llave].asistencias += 1;
      } else {
        conteo[llave].faltas += 1;
      }
    });
    return Object.values(conteo);
  }, [asistenciasFiltradas]);

  // --- EXPORTAR A EXCEL CON GRÁFICA ---
  const exportarExcel = async () => {
    if (asistenciasFiltradas.length === 0) {
      mostrarMensaje('No existen registros para exportar.', 'error');
      return;
    }

    setExportando(true);
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Asistencias');

      worksheet.mergeCells('A1:G1'); // Ampliado a G por la materia
      worksheet.getCell('A1').value = 'SAGA - Reporte de Asistencias';
      worksheet.getCell('A1').font = { size: 16, bold: true };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };

      worksheet.getCell('A2').value = `Docente: ${usuario?.nombre || 'Docente'}`;
      worksheet.getCell('A3').value = `Fecha: ${new Date().toLocaleString()}`;
      worksheet.getCell('A4').value = `Total: ${total} | Asistencias: ${presentes} | Faltas: ${faltas}`;

      const startRow = 6;
      worksheet.getRow(startRow).values = ["No.", "Alumno", "Materia", "Carrera", "Grupo", "Fecha", "Estado"];
      worksheet.getRow(startRow).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(startRow).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B5CF6' } };

      asistenciasFiltradas.forEach((a, index) => {
        const row = worksheet.addRow([
          index + 1,
          a.nombre_alumno,
          a.nombre_materia,
          a.nombre_carrera,
          a.nombre_grupo,
          String(a.fecha_real).substring(0, 10),
          a.estado || 'Presente'
        ]);
        if (index % 2 === 0) {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };
        }
      });

      worksheet.columns = [
        { width: 5 }, { width: 30 }, { width: 30 }, { width: 30 }, { width: 15 }, { width: 15 }, { width: 15 }
      ];

      const wsChart = workbook.addWorksheet('Gráfica');
      wsChart.getCell('B2').value = 'Asistencias por Carrera';
      wsChart.getCell('B2').font = { size: 14, bold: true };

      let base64Image = null;
      if (chartRef.current) {
        const canvas = await html2canvas(chartRef.current, { backgroundColor: '#ffffff' });
        base64Image = canvas.toDataURL('image/png');
      }

      if (base64Image) {
        const imageId = workbook.addImage({ base64: base64Image, extension: 'png' });
        wsChart.addImage(imageId, { tl: { col: 1, row: 3 }, ext: { width: 800, height: 400 } });
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const fechaArchivo = new Date().toISOString().slice(0, 10);
      const nombreArchivo = hayFiltrosActivos ? `Reporte_Filtrado_${fechaArchivo}.xlsx` : `Reporte_General_${fechaArchivo}.xlsx`;
      saveAs(blob, nombreArchivo);

      mostrarMensaje('¡Reporte Excel generado correctamente!', 'exito');
    } catch (error) {
      console.error(error);
      mostrarMensaje('Error al generar el archivo Excel.', 'error');
    } finally {
      setExportando(false);
    }
  };

  // --- EXPORTAR A PDF CON GRÁFICA ---
  const exportarPDF = async () => {
    if (asistenciasFiltradas.length === 0) {
      mostrarMensaje('No existen registros para exportar.', 'error');
      return;
    }

    setExportando(true);
    try {
      const doc = new jsPDF();
      doc.setFillColor(139, 92, 246);
      doc.rect(0, 0, 210, 35, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('SAGA', 14, 15);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text('Reporte Oficial de Asistencias Académicas', 14, 23);
      doc.setFontSize(9);
      doc.text(`Docente: ${usuario?.nombre || 'Docente'}`, 14, 30);
      doc.text(`Fecha: ${new Date().toLocaleString()}`, 150, 30);

      let yPos = 45;
      if (chartRef.current && datosGrafica.length > 0) {
        const canvas = await html2canvas(chartRef.current, { backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        doc.addImage(imgData, 'PNG', 14, yPos, 180, 80);
        yPos += 90;
      }

      const tableColumn = ["No.", "Alumno", "Materia", "Carrera", "Grupo", "Fecha", "Estado"];
      const tableRows = asistenciasFiltradas.map((a, index) => [
        index + 1,
        a.nombre_alumno,
        a.nombre_materia,
        a.nombre_carrera,
        a.nombre_grupo,
        String(a.fecha_real).substring(0, 10),
        a.estado || 'Presente'
      ]);

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: yPos,
        theme: 'striped',
        styles: { fontSize: 8, cellPadding: 3, textColor: [50, 50, 50] },
        headStyles: { fillColor: [139, 92, 246], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 243, 255] },
        columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 5: { cellWidth: 25, halign: 'center' }, 6: { cellWidth: 20, halign: 'center' } }
      });

      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Total de registros: ${total} | Asistencias: ${presentes} | Faltas: ${faltas}`, 14, finalY);

      const fechaArchivo = new Date().toISOString().slice(0, 10);
      const nombreArchivo = hayFiltrosActivos ? `Reporte_Filtrado_${fechaArchivo}.pdf` : `Reporte_General_${fechaArchivo}.pdf`;
      doc.save(nombreArchivo);

      mostrarMensaje('¡Reporte PDF generado correctamente!', 'exito');
    } catch (error) {
      console.error(error);
      mostrarMensaje('Error al generar el archivo PDF.', 'error');
    } finally {
      setExportando(false);
    }
  };

  const limpiarFiltros = () => {
    setCarreraSeleccionada('');
    setGrupoSeleccionado('');
    setFechaInicio('');
    setFechaFin('');
    setBusqueda('');
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 size={40} className="animate-spin text-purple-400" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <AnimatePresence>
        {mensaje && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] print:hidden"
          >
            <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-xl border ${
              tipoMensaje === 'exito'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-emerald-900/40'
                : 'bg-red-500/15 border-red-500/40 text-red-300 shadow-red-900/40'
            }`}>
              {tipoMensaje === 'exito' ? (
                <CheckCircle size={22} className="text-emerald-400" />
              ) : (
                <AlertCircle size={22} className="text-red-400" />
              )}
              <span className="font-semibold text-sm">{mensaje}</span>
              <button onClick={() => setMensaje('')} className="ml-2 text-gray-400 hover:text-white transition text-xl leading-none">×</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white/[0.02] backdrop-blur-[30px] border border-purple-500/20 p-8 rounded-[2rem] shadow-[0_8px_32px_rgba(139,92,246,0.1)] print:hidden">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-5">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <motion.div whileHover={{ rotate: 10, scale: 1.1 }} className="p-3 rounded-xl bg-purple-500/10">
                  <FileSpreadsheet className="text-purple-400" size={27} />
                </motion.div>
                <span className="text-purple-400 text-xs font-bold tracking-[0.2em] uppercase">Docente</span>
              </div>
              <h1 className="text-3xl font-bold text-white">Reportes de Asistencias</h1>
              <p className="text-[#a3a3a3] mt-2 text-sm">Hola {usuario?.nombre}, consulta y descarga los registros.</p>
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 print:hidden">
          {[
            { titulo: 'Total filtrados', valor: total, icon: ClipboardList, color: 'text-purple-400', bg: 'bg-purple-500/10' },
            { titulo: 'Asistencias', valor: presentes, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            { titulo: 'Faltas', valor: faltas, icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
            { titulo: 'Porcentaje', valor: `${total > 0 ? Math.round((presentes/total)*100) : 0}%`, icon: TrendingUp, color: 'text-blue-400', bg: 'bg-blue-500/10' }
          ].map((item, index) => (
            <motion.div key={item.titulo} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} whileHover={{ y: -5, scale: 1.02 }} className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-lg shadow-black/20">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[#a3a3a3] text-sm">{item.titulo}</p>
                  <h2 className="text-3xl font-bold text-white mt-2">{item.valor}</h2>
                </div>
                <div className={`p-3 rounded-xl ${item.bg}`}>
                  <item.icon size={28} className={item.color} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 md:p-8 print:hidden">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 className="text-purple-400" size={23} />
            <h2 className="text-white font-bold text-xl">Asistencias por Carrera</h2>
          </div>

          <div ref={chartRef} className="w-full h-[300px] bg-[#0b0b14] p-4 rounded-xl">
            {datosGrafica.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datosGrafica} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="name" stroke="#a3a3a3" tick={{ fill: '#a3a3a3', fontSize: 12 }} />
                  <YAxis stroke="#a3a3a3" tick={{ fill: '#a3a3a3', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#17152A', border: '1px solid #333', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                  <Legend wrapperStyle={{ paddingTop: '10px' }} />
                  <Bar dataKey="asistencias" name="Asistencias" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="faltas" name="Faltas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-500">No hay datos para mostrar en la gráfica.</div>
            )}
          </div>
        </motion.div>

        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 md:p-8 print:hidden">
          <div className="flex items-center gap-3 mb-6">
            <Filter className="text-purple-400" size={23} />
            <h2 className="text-white font-bold text-xl">Filtros <span className="text-sm font-normal text-gray-400 ml-2">(Opcionales)</span></h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
            <div>
              <label className="text-gray-400 text-sm block mb-2">Carrera</label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-3.5 text-purple-400" size={18} />
                <select value={carreraSeleccionada} onChange={e => setCarreraSeleccionada(e.target.value)} className="w-full bg-[#17152A] border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white outline-none focus:border-purple-500 transition-all">
                  <option value="">Todas las carreras</option>
                  {carreras.map(c => <option key={c.id_carrera} value={c.id_carrera}>{c.nombre}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Grupo</label>
              <div className="relative">
                <Users className="absolute left-3 top-3.5 text-purple-400" size={18} />
                <select value={grupoSeleccionado} onChange={e => setGrupoSeleccionado(e.target.value)} className="w-full bg-[#17152A] border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white outline-none focus:border-purple-500 transition-all">
                  <option value="">Todos los grupos</option>
                  {grupos.filter(g => !carreraSeleccionada || String(g.id_carrera) === String(carreraSeleccionada)).map(g => <option key={g.id_grupo} value={g.id_grupo}>{g.nombre}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Desde (Opcional)</label>
              <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} className="w-full bg-[#17152A] border border-white/10 rounded-xl py-3 px-4 text-white outline-none focus:border-purple-500 transition-all" />
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Hasta (Opcional)</label>
              <input type="date" value={fechaFin} min={fechaInicio || undefined} onChange={e => setFechaFin(e.target.value)} className="w-full bg-[#17152A] border border-white/10 rounded-xl py-3 px-4 text-white outline-none focus:border-purple-500 transition-all" />
            </div>

            <div>
              <label className="text-gray-400 text-sm block mb-2">Buscar Alumno</label>
              <div className="relative">
                <Search className="absolute left-3 top-3.5 text-purple-400" size={18} />
                <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Nombre..." className="w-full bg-[#17152A] border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white outline-none focus:border-purple-500 transition-all" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-4 mt-7">
            <button onClick={limpiarFiltros} className="text-gray-400 hover:text-white text-sm transition-colors underline-offset-4 hover:underline">Limpiar filtros</button>
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-xs">{asistenciasFiltradas.length} registros encontrados</span>

              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={exportarExcel} disabled={exportando || total === 0} className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 text-white px-5 py-3 rounded-xl font-semibold transition shadow-lg shadow-green-900/30">
                {exportando ? <Loader2 className="animate-spin" size={18} /> : <FileSpreadsheet size={18} />}
                {hayFiltrosActivos ? 'Excel Filtrado' : 'Excel General'}
              </motion.button>

              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={exportarPDF} disabled={exportando || total === 0} className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white px-5 py-3 rounded-xl font-semibold transition shadow-lg shadow-red-900/30">
                {exportando ? <Loader2 className="animate-spin" size={18} /> : <FileDown size={18} />}
                {hayFiltrosActivos ? 'PDF Filtrado' : 'PDF General'}
              </motion.button>
            </div>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 print:bg-white print:text-black print:border-none print:shadow-none">
          <div className="flex items-center justify-between mb-6 print:hidden">
            <div className="flex items-center gap-3">
              <FileText className="text-purple-400" size={23} />
              <h2 className="text-white font-bold text-xl">Registros de asistencia</h2>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={cargarDatos}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/10 text-gray-300 hover:bg-white/10 transition disabled:opacity-40"
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} /> Actualizar
            </motion.button>
          </div>

          <div className="hidden print:block mb-6">
            <h1 className="text-2xl font-bold text-black text-center">SAGA - Reporte de Asistencias</h1>
            <p className="text-center text-gray-600">Docente: {usuario?.nombre}</p>
            <p className="text-center text-gray-600">Generado el: {new Date().toLocaleDateString()}</p>
            <hr className="my-4 border-gray-300" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[950px]">
              <thead>
                <tr className="border-b border-white/10 print:border-black text-gray-500 text-xs uppercase">
                  <th className="py-4 px-3">Alumno</th>
                  <th className="py-4 px-3">Materia</th> {/* <-- NUEVA COLUMNA */}
                  <th className="py-4 px-3">Carrera</th>
                  <th className="py-4 px-3">Grupo</th>
                  <th className="py-4 px-3">Fecha</th>
                  <th className="py-4 px-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {asistenciasFiltradas.map((a, index) => (
                  <motion.tr initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.02 }} key={a.id_asistencia || index} className="border-b border-white/5 print:border-gray-300 hover:bg-white/[0.03] transition-colors">
                    <td className="py-4 px-3 text-white print:text-black text-sm font-medium">{a.nombre_alumno}</td>
                    <td className="py-4 px-3 text-purple-400 print:text-gray-700 text-sm">{a.nombre_materia}</td> {/* <-- DATO NUEVO */}
                    <td className="py-4 px-3 text-gray-400 print:text-gray-700 text-sm">{a.nombre_carrera}</td>
                    <td className="py-4 px-3 text-gray-400 print:text-gray-700 text-sm">{a.nombre_grupo}</td>
                    <td className="py-4 px-3 text-gray-400 print:text-gray-700 text-sm">{String(a.fecha_real).substring(0, 10)}</td>
                    <td className="py-4 px-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold print:bg-transparent print:border print:border-black print:text-black shadow-sm ${
                        String(a.estado).toLowerCase() === 'presente' || String(a.estado).toLowerCase() === 'retardo'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {a.estado || 'Presente'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
                {asistenciasFiltradas.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-12">
                      <ClipboardList size={35} className="mx-auto text-gray-600 mb-3" />
                      <p className="text-gray-400">No se encontraron registros de asistencia.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.section>
      </div>
    </Layout>
  );
}