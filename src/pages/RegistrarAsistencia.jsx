import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle, AlertCircle, Loader2, QrCode, User } from "lucide-react";
import api from "../api/axios";
import { useAuthStore } from "../store/authStore";

export default function RegistrarAsistencia() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const usuario = useAuthStore((s) => s.usuario);
  
  const tokenQR = searchParams.get('token');
  const [estado, setEstado] = useState('formulario');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (!usuario) navigate('/login');
    if (!tokenQR) {
      setEstado('error');
      setMensaje('No se encontró un token válido en el enlace.');
    }
  }, [usuario, tokenQR, navigate]);

  const registrarAsistencia = async (e) => {
    e.preventDefault();
    if (!tokenQR) return;

    setEstado('cargando');

    try {
      const idUsuario = usuario.id_usuario || usuario.id_estudiante || usuario.id;

      if (!idUsuario) {
        throw new Error("No se encontró el ID de usuario en tu sesión.");
      }

      // Extraemos el id_asignacion por si el backend lo requiere
      let idAsignacionExtraido = null;
      try {
        const base64Url = tokenQR.split('.')[1];
        if (base64Url) {
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            idAsignacionExtraido = JSON.parse(jsonPayload).id_asignacion;
        }
      } catch (e) {
        console.log("No se pudo extraer id_asignacion del token", e);
      }

      // LA RUTA EXACTA (sin el -qr) para que coincida con tu backend
      await api.post('/asistencias/qr/escanear', {
        token_qr: tokenQR,
        id_estudiante: idUsuario,
        id_asignacion: idAsignacionExtraido 
      });

      setEstado('exito');
      setMensaje('¡Tu asistencia ha sido registrada correctamente!');
      setTimeout(() => navigate('/alumno-dashboard'), 3000);

    } catch (error) {
      setEstado('error');
      const detalleError = error.response?.data?.detail;
      let mensajeError = 'Error al registrar la asistencia.';

      if (typeof detalleError === 'string') {
        mensajeError = detalleError;
      } else if (Array.isArray(detalleError)) {
        mensajeError = detalleError.map(err => `${err.loc ? err.loc.join('.') : 'error'}: ${err.msg}`).join(', ');
      } else if (error.message) {
        mensajeError = error.message;
      }
      
      console.error("🔥 Error al registrar:", error.response?.data || error.message);
      setMensaje(mensajeError);
    }
  };

  if (!usuario) return null;

  return (
    <div className="min-h-screen bg-[#0b0b14] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[#17152A] border border-purple-500/30 p-8 rounded-3xl max-w-md w-full shadow-2xl">
        
        {estado === 'formulario' && (
          <>
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-purple-500/20 rounded-full"><QrCode size={40} className="text-purple-400" /></div>
            </div>
            <h1 className="text-2xl font-bold text-white text-center mb-2">Registrar Asistencia</h1>
            <p className="text-gray-400 text-center mb-8 text-sm">Hola {usuario.nombre}, confirma tu asistencia.</p>

            <div className="bg-[#0b0b14] p-4 rounded-xl border border-white/10 mb-6">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-2"><User size={12}/> Alumno detectado</p>
              <p className="text-white text-sm">{usuario.nombre} {usuario.apellido_paterno}</p>
            </div>

            <form onSubmit={registrarAsistencia}>
              <button 
                type="submit" 
                disabled={!tokenQR} 
                className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition flex justify-center items-center gap-2"
              >
                Confirmar Mi Asistencia
              </button>
            </form>
          </>
        )}

        {estado === 'cargando' && (
          <div className="flex flex-col items-center py-10">
            <Loader2 className="animate-spin text-purple-500 mb-4" size={50} />
            <h2 className="text-white text-xl font-semibold">Registrando...</h2>
          </div>
        )}

        {estado === 'exito' && (
          <div className="flex flex-col items-center py-10 text-center">
            <CheckCircle className="text-emerald-500 mb-4" size={70} />
            <h2 className="text-2xl font-bold text-white mb-2">¡Listo!</h2>
            <p className="text-gray-400">{mensaje}</p>
          </div>
        )}

        {estado === 'error' && (
          <div className="flex flex-col items-center py-10 text-center">
            <AlertCircle className="text-red-500 mb-4" size={70} />
            <h2 className="text-2xl font-bold text-white mb-2">Atención</h2>
            <p className="text-gray-400">{mensaje}</p>
            <button 
              onClick={() => setEstado('formulario')} 
              className="mt-6 bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-xl transition"
            >
              Volver a intentar
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}