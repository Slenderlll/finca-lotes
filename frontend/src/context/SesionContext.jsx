import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { almacen, cuandoSeRechaceElToken } from '../api/cliente.js';
import { authApi } from '../api/servicios.js';

const SesionContext = createContext(null);

// Estado de autenticación de toda la aplicación: quién entró, con qué rol, y cómo
// entrar y salir. El token vive en localStorage para sobrevivir a una recarga.
export function ProveedorSesion({ children }) {
  const navegar = useNavigate();
  const [sesion, setSesion] = useState(() => almacen.leer());
  // Con una sesión guardada, se confirma con el servidor antes de mostrar pantallas privadas
  const [verificando, setVerificando] = useState(() => Boolean(almacen.leer()));
  // Por qué terminó la última sesión: 'usuario' (pulsó Salir) o 'expirada' (el servidor
  // rechazó el token). RutaProtegida lo usa para no recordar la página de alguien que salió.
  const [motivoSalida, setMotivoSalida] = useState(null);

  const salir = useCallback((motivo = 'usuario') => {
    almacen.borrar();
    setMotivoSalida(motivo);
    setSesion(null);
    navegar(motivo === 'expirada' ? '/login?motivo=expirada' : '/login', { replace: true });
  }, [navegar]);

  // Si en cualquier petición el servidor rechaza el token, se cierra la sesión
  useEffect(() => {
    cuandoSeRechaceElToken(() => salir('expirada'));
  }, [salir]);

  // El token guardado pudo vencer desde la última visita, o el rol pudo cambiar
  useEffect(() => {
    const guardada = almacen.leer();
    if (!guardada) return;
    authApi.perfil()
      .then(({ usuario }) => {
        const actualizada = { token: guardada.token, usuario };
        almacen.guardar(actualizada);
        setSesion(actualizada);
      })
      .catch(() => {
        // Un 401 ya lo atendió cuandoSeRechaceElToken; sin red se conserva la sesión local
      })
      .finally(() => setVerificando(false));
  }, []);

  const iniciar = useCallback((nueva) => {
    almacen.guardar(nueva);
    setMotivoSalida(null);
    setSesion(nueva);
    return nueva.usuario;
  }, []);

  const valor = useMemo(() => ({
    usuario: sesion?.usuario ?? null,
    esAdmin: sesion?.usuario?.rol === 'admin',
    verificando,
    motivoSalida,
    entrar: async (datos) => iniciar(await authApi.login(datos)),
    registrar: async (datos) => iniciar(await authApi.registro(datos)),
    salir: () => salir(),
  }), [sesion, verificando, motivoSalida, iniciar, salir]);

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export const useSesion = () => {
  const contexto = useContext(SesionContext);
  if (!contexto) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>');
  return contexto;
};
