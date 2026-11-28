
import { create } from 'zustand';

const obtenerUsuarioGuardado = () => {
  try {
    const usuario = localStorage.getItem('usuario');
    return usuario ? JSON.parse(usuario) : null;
  } catch (error) {
    console.error('Error al recuperar usuario:', error);
    localStorage.removeItem('usuario');
    return null;
  }
};

export const useAuthStore = create((set) => ({
  usuario: obtenerUsuarioGuardado(),
  token: localStorage.getItem('token') || null,

  login: (usuario, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));

    set({
      usuario,
      token,
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    set({
      usuario: null,
      token: null,
    });
  },
}));
