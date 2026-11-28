import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuthStore } from '../store/authStore';
import api from '../api/axios';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Link as LinkIcon, CheckCircle, AlertCircle, Camera, BookOpen, Clock, Loader2 } from 'lucide-react';

export default function AlumnoDashboard() {
  const usuario = useAuthStore((s) => s.usuario);
  const navigate = useNavigate();

  const [tabActiva, setTabActiva] = useState('camara'); // 'camara' | 'manual' | 'mis-clases'
  const [enlaceManual, setEnlaceManual] = useState('');
  const [error, setError] = useState('');
  
  // Estados para la nueva pestaña "Mis Clases"
  const [qrsActivos, setQrsActivos] = useState([]);
  const [cargandoQrs, setCargandoQrs] = useState(false);

  // --- LÓGICA PARA CARGAR LOS QRs ACTIVOS DEL ALUMNO ---
  useEffect(() => {
    if (tabActiva === 'mis-clases' && usuario) {
      setCargandoQrs(true);
      // Usamos el ID del usuario (como vimos en tu base de datos)
      const idUsuario = usuario.id_usuario || usuario.id_estudiante || usuario.id;
      
      api.get(`/asistencias/qr/activos-alumno/${idUsuario}`)
        .then(res => setQrsActivos(res.data))
        .catch(err => {
          console.error("Error al cargar QRs activos:", err);
          setError("No se pudieron cargar las clases activas.");
        })
        .finally(() => setCargandoQrs(false));
    }
  }, [tabActiva, usuario]);

  // --- LÓGICA PARA ESCANEAR CON LA CÁMARA ---
  useEffect(() => {
    if (tabActiva !== 'camara') return;

    const scanner = new Html5QrcodeScanner('reader', {
      qrbox: { width: 250, height: 250 },
      fps: 10,
    });

    const onScanSuccess = (decodedText) => {
      scanner.clear();
      if (decodedText.includes('/asistencia-alumno?token=')) {
        const urlObj = new URL(decodedText);
        navigate(urlObj.pathname + urlObj.search);
      } else {
        navigate(`/asistencia-alumno?token=${decodedText}`);
      }
    };

    scanner.render(onScanSuccess, () => {});

    return () => {
      scanner.clear().catch(error => console.error("Error al cerrar escáner", error));
    };
  }, [tabActiva, navigate]);

  // --- LÓGICA PARA PEGAR EL ENLACE MANUAL ---
  const procesarEnlaceManual = (e) => {
    e.preventDefault();
    setError('');

    if (!enlaceManual) {
      setError('Por favor, pega el enlace o token.');
      return;
    }

    try {
      if (enlaceManual.includes('token=')) {
        const token = enlaceManual.split('token=')[1].split('&')[0];
        navigate(`/asistencia-alumno?token=${token}`);
      } else {
        navigate(`/asistencia-alumno?token=${enlaceManual}`);
      }
    } catch (err) {
      setError('El enlace no es válido.');
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#0b0b14] p-6 text-white flex flex-col items-center justify-center">
        <div className="max-w-md w-full bg-[#17152A] border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Hola, {usuario?.nombre}</h1>
            <p className="text-gray-400 text-sm">Registra tu asistencia para la clase actual.</p>
          </div>

          {/* PESTAÑAS */}
          <div className="flex bg-[#0b0b14] p-1 rounded-xl mb-6 overflow-x-auto">
            <button
              onClick={() => setTabActiva('camara')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                tabActiva === 'camara' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Camera size={18} /> Cámara
            </button>
            <button
              onClick={() => setTabActiva('manual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                tabActiva === 'manual' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LinkIcon size={18} /> Enlace
            </button>
            <button
              onClick={() => setTabActiva('mis-clases')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                tabActiva === 'mis-clases' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}
            >
              <BookOpen size={18} /> Mis Clases
            </button>
          </div>

          {/* CONTENIDO DE LA PESTAÑA: CÁMARA */}
          {tabActiva === 'camara' && (
            <div className="flex flex-col items-center">
              <p className="text-gray-400 text-sm mb-4 text-center">
                Apunta la cámara de tu dispositivo al código QR que muestra el docente.
              </p>
              <div id="reader" className="w-full rounded-xl overflow-hidden border-2 border-purple-500/50 bg-black"></div>
              <p className="text-xs text-gray-500 mt-4 text-center">
                Si la cámara no carga, asegúrate de dar los permisos necesarios en tu navegador.
              </p>
            </div>
          )}

          {/* CONTENIDO DE LA PESTAÑA: MANUAL */}
          {tabActiva === 'manual' && (
            <form onSubmit={procesarEnlaceManual} className="space-y-4">
              <p className="text-gray-400 text-sm mb-2 text-center">
                Si estás en una computadora, copia el enlace de abajo del QR y pégalo aquí.
              </p>
              
              <div className="relative">
                <QrCode className="absolute left-3 top-3.5 text-purple-400" size={20} />
                <input
                  type="text"
                  placeholder="Ej: http://localhost:5173/asistencia-alumno?token=..."
                  value={enlaceManual}
                  onChange={(e) => setEnlaceManual(e.target.value)}
                  className="w-full bg-[#0b0b14] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm outline-none focus:border-purple-500 transition-all"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg">
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition flex justify-center items-center gap-2"
              >
                <CheckCircle size={18} /> Ir al Formulario
              </button>
            </form>
          )}

          {/* CONTENIDO DE LA PESTAÑA: MIS CLASES (NUEVA) */}
          {tabActiva === 'mis-clases' && (
            <div className="space-y-4">
              {cargandoQrs ? (
                <div className="flex flex-col items-center py-10">
                  <Loader2 className="animate-spin text-purple-500 mb-2" size={30} />
                  <p className="text-gray-400 text-sm">Buscando clases activas...</p>
                </div>
              ) : qrsActivos.length === 0 ? (
                <div className="text-center py-10 bg-[#0b0b14] rounded-xl border border-white/5">
                  <Clock size={40} className="mx-auto text-gray-600 mb-3" />
                  <p className="text-gray-400 text-sm">No hay clases con pase de lista abierto en este momento.</p>
                </div>
              ) : (
                qrsActivos.map((qr) => (
                  <div key={qr.id_sesion} className="bg-[#0b0b14] p-6 rounded-xl border border-purple-500/30 flex flex-col items-center">
                    <h3 className="text-xl font-bold text-purple-400 text-center">{qr.materia}</h3>
                    <p className="text-gray-400 text-sm mb-4 text-center">{qr.tema}</p>
                    
                    <div className="bg-white p-4 rounded-xl mb-4 shadow-lg">
                      <QRCodeSVG 
                        value={`${window.location.origin}/asistencia-alumno?token=${encodeURIComponent(qr.token_qr)}`} 
                        size={180} 
                      />
                    </div>

                    <button 
                      onClick={() => navigate(`/asistencia-alumno?token=${qr.token_qr}`)}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition flex justify-center items-center gap-2"
                    >
                      <CheckCircle size={18} /> Registrar Asistencia
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
}