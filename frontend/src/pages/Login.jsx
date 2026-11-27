import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useSesion } from '../context/SesionContext.jsx';
import useTitulo from '../hooks/useTitulo.js';
import Campo from '../components/Campo.jsx';

const LONGITUD_MINIMA_PASSWORD = 8;

const MODOS = {
  login: {
    titulo: 'Inicia sesión',
    subtitulo: 'Entra para registrar y editar los lotes de café.',
    boton: 'Iniciar sesión',
    cambioTexto: '¿Aún no tienes cuenta?',
    cambioBoton: 'Crear una cuenta',
  },
  registro: {
    titulo: 'Crea tu cuenta',
    subtitulo: 'Las cuentas nuevas pueden registrar y editar lotes.',
    boton: 'Crear cuenta',
    cambioTexto: '¿Ya tienes cuenta?',
    cambioBoton: 'Iniciar sesión',
  },
};

// Validación inmediata en el navegador; la definitiva siempre la hace el servidor
const validar = (modo, { nombre, correo, password }, correoValido) => {
  const errores = {};
  if (modo === 'registro' && nombre.trim().length < 2) errores.nombre = 'Escribe tu nombre.';
  if (!correo.trim()) errores.correo = 'Escribe tu correo.';
  else if (!correoValido) errores.correo = 'Escribe un correo válido.';
  if (!password) errores.password = 'Escribe tu contraseña.';
  else if (modo === 'registro' && password.length < LONGITUD_MINIMA_PASSWORD) {
    errores.password = `La contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres.`;
  }
  return errores;
};

export default function Login() {
  const { usuario, entrar, registrar } = useSesion();
  const navegar = useNavigate();
  const { state } = useLocation();
  const [parametros] = useSearchParams();
  const refCorreo = useRef(null);

  const [modo, setModo] = useState('login');
  const [datos, setDatos] = useState({ nombre: '', correo: '', password: '' });
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState(parametros.get('motivo') === 'expirada' ? 'Tu sesión expiró. Inicia sesión de nuevo.' : '');
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const textos = MODOS[modo];
  useTitulo(textos.titulo);

  // Quien ya tiene sesión no necesita esta pantalla
  if (usuario && !enviando) return <Navigate to="/" replace />;

  const cambiar = ({ target }) => {
    setDatos((previos) => ({ ...previos, [target.name]: target.value }));
    setErrores((previos) => ({ ...previos, [target.name]: undefined }));
  };

  const cambiarModo = () => {
    setModo((actual) => (actual === 'login' ? 'registro' : 'login'));
    setErrores({});
    setAviso('');
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setAviso('');
    const encontrados = validar(modo, datos, refCorreo.current?.validity.valid ?? true);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      document.getElementById(primero)?.focus();
      return;
    }

    setEnviando(true);
    try {
      if (modo === 'registro') await registrar(datos);
      else await entrar({ correo: datos.correo, password: datos.password });
      navegar(state?.desde ?? '/', { replace: true });
    } catch (err) {
      if (err.detalles?.length) setErrores(Object.fromEntries(err.detalles.map(({ campo, mensaje }) => [campo, mensaje])));
      else setAviso(err.message);
      setEnviando(false);
    }
  };

  return (
    <div className="pagina-login">
      <aside className="login-portada" aria-hidden="true">
        <img className="login-portada-img" src="/img/hero-cafetal.svg" alt="" />
        <blockquote><p>Cada lote, desde la parcela hasta la bodega.</p></blockquote>
      </aside>

      <main className="login-panel">
        <Link className="marca" to="/">
          <img src="/img/logo.svg" alt="" width="44" height="44" />
          <span>Finca Monte Nublado</span>
        </Link>

        <div className="login-contenido">
          <h1>{textos.titulo}</h1>
          <p className="login-subtitulo">{textos.subtitulo}</p>

          {aviso && <div className="aviso aviso-error" role="alert">{aviso}</div>}

          <form id="formulario" onSubmit={enviar} noValidate>
            {modo === 'registro' && (
              <Campo nombre="nombre" etiqueta="Nombre" error={errores.nombre}>
                <input type="text" autoComplete="name" maxLength={80} value={datos.nombre} onChange={cambiar} />
              </Campo>
            )}

            <Campo nombre="correo" etiqueta="Correo" error={errores.correo}>
              <input ref={refCorreo} type="email" autoComplete="username" inputMode="email" value={datos.correo} onChange={cambiar} />
            </Campo>

            <div className="campo">
              <label htmlFor="password">Contraseña</label>
              <div className="campo-password">
                <input
                  id="password"
                  name="password"
                  type={verPassword ? 'text' : 'password'}
                  autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                  value={datos.password}
                  onChange={cambiar}
                  aria-invalid={errores.password ? 'true' : undefined}
                  aria-describedby={errores.password ? 'password-error' : undefined}
                />
                <button className="boton-ver" type="button" aria-pressed={verPassword} onClick={() => setVerPassword((v) => !v)}>
                  {verPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              {modo === 'registro' && <p className="campo-ayuda">Mínimo {LONGITUD_MINIMA_PASSWORD} caracteres.</p>}
              <p className="campo-error" id="password-error">{errores.password}</p>
            </div>

            <button className="boton boton-primario boton-ancho" type="submit" disabled={enviando}>
              {enviando ? 'Un momento…' : textos.boton}
            </button>
          </form>

          <p className="login-cambio">
            {textos.cambioTexto}{' '}
            <button className="boton-enlace" type="button" onClick={cambiarModo}>{textos.cambioBoton}</button>
          </p>
          <p className="login-cambio"><Link to="/">Ver el inventario sin iniciar sesión</Link></p>
        </div>
      </main>
    </div>
  );
}
