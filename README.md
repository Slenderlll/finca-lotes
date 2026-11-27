# Finca Monte Nublado · Inventario de lotes de café

Aplicación full stack para registrar los lotes de café de una finca: de qué parcela vienen, cuántos kilos hay, a qué precio, con qué puntaje de catación y en qué estado están. También cotiza cada lote en dólares, euros o yenes con el tipo de cambio del día.

Entrega final del reto · Desarrollo Full Stack · Universidad Tecmilenio

- **Aplicación publicada:** https://finca-lotes.vercel.app
- **Versión del avance:** etiqueta [`avance-reto`](https://github.com/Slenderlll/finca-lotes/tree/avance-reto)

**Tecnologías:** React 19, React Router 7 y Vite (frontend) · Node.js 22, Express 5, MongoDB con Mongoose, JWT, bcryptjs y express-validator (backend) · Frankfurter (API externa) · Jest, Vitest, Testing Library, Playwright y Newman (pruebas) · Vercel y MongoDB Atlas (nube).

## Del avance a la entrega final

| Avance del reto | Entrega final |
|---|---|
| Frontend en HTML, CSS y JavaScript sin framework, en dos páginas | React con React Router: 6 pantallas, rutas protegidas y estado de sesión compartido |
| Sin datos externos | Tipo de cambio MXN → USD, EUR y JPY desde la API de Frankfurter, con caché, validación y manejo de fallas |
| Roles solo en la API; el admin se creaba con un script | Pantalla de **Usuarios** para que el admin cambie roles y elimine cuentas |
| Filtros por estado, variedad y búsqueda | Además, orden por precio, puntaje o kilos, y los filtros viven en la URL |
| 25 pruebas con `node:test` | 63 pruebas de backend con Jest, 35 de frontend con Vitest, un flujo de 22 pasos con Playwright y 19 peticiones de Postman |
| Despliegue en Vercel con una sola función | Vercel sirve React como sitio estático y la API como función; integración continua con GitHub Actions |

El diseño (paleta, tipografías, tarjetas y diálogos) se conservó: los mismos archivos CSS del avance se importan en React.

## Reglas de negocio

| Acción | Sin sesión | Operador | Admin |
|---|---|---|---|
| Consultar el inventario, el detalle y el resumen | ✅ | ✅ | ✅ |
| Usar el cotizador de exportación | ❌ va al login | ✅ | ✅ |
| Crear y editar lotes | ❌ 401 | ✅ | ✅ |
| Eliminar lotes | ❌ 401 | ❌ 403 | ✅ |
| Ver y administrar usuarios | ❌ 401 | ❌ 403 | ✅ (excepto su propia cuenta) |

Toda cuenta nueva es `operador`. El primer admin lo crea `npm run seed`; después, cualquier admin puede promover a otras cuentas desde la pantalla Usuarios.

## Arquitectura

```
Navegador (React + React Router)
   │  fetch /api/...  con  Authorization: Bearer <JWT>
   ▼
Express 5 ── helmet, cors, express.json
   ├─ routes → middleware (autenticar, permitirRoles, validaciones) → controllers
   │                                                    ├─ models (Mongoose) → MongoDB Atlas
   │                                                    └─ services/tipoCambio → API de Frankfurter
   └─ manejadorErrores: toda respuesta de error es JSON
```

En la nube, Vercel publica `frontend/dist` como sitio estático y manda `/api/*` a la función `api/index.js`, que reutiliza la misma aplicación de Express. En local, `npm start` sirve las dos cosas desde un solo servidor.

## Estructura

```
finca-lotes/
├── api/index.js                 # Función de Vercel: conecta a MongoDB y delega en Express
├── backend/
│   ├── src/
│   │   ├── config/              # env.js (variables validadas al arrancar) y db.js
│   │   ├── models/              # Usuario, Lote
│   │   ├── controllers/         # auth, lotes, usuarios, tipoCambio
│   │   ├── routes/              # Una ruta por recurso con sus middleware
│   │   ├── middleware/          # auth (JWT y roles), validaciones, errores
│   │   ├── services/            # tipoCambio.js: cliente de la API externa con caché
│   │   ├── app.js               # Configuración de Express
│   │   └── server.js            # Servidor en local o en Render/Docker
│   ├── scripts/                 # seed.js (datos iniciales), db-local.js (MongoDB sin instalar)
│   └── tests/                   # Jest: auth, lotes, usuarios, tipoCambio, middleware, general, vercel
├── frontend/
│   ├── index.html
│   ├── public/img/
│   └── src/
│       ├── api/                 # cliente.js (fetch, token, errores) y servicios.js
│       ├── context/             # SesionContext (autenticación), AvisosContext
│       ├── hooks/               # useTipoCambio, useRetraso, useTitulo
│       ├── components/          # Layout, RutaProtegida, TarjetaLote, DialogoLote, Filtros…
│       ├── pages/               # Inventario, DetalleLote, Cotizador, Usuarios, Login, NoEncontrada
│       ├── styles/              # CSS del avance más final.css
│       └── pruebas/             # Vitest + Testing Library
├── e2e/flujo-completo.js        # Playwright: recorrido completo con capturas
├── docs/
│   ├── API.md                   # Referencia de endpoints
│   ├── finca-lotes.postman_collection.json
│   ├── capturas/avance/ y capturas/final/
│   └── pruebas/                 # Resultados de Playwright y Newman
├── .github/workflows/pruebas.yml
├── vercel.json · render.yaml · Dockerfile
└── .env.example
```

## Pantallas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Inventario: resumen (con equivalente en USD), filtros, orden, paginación y CRUD | Público |
| `/lotes/:id` | Detalle del lote y su valor en USD, EUR y JPY | Público |
| `/cotizador` | Cotización de exportación con el tipo de cambio del día | Operador o admin |
| `/usuarios` | Administración de cuentas y roles | Admin |
| `/login` | Inicio de sesión y registro | Público |

## Cómo ejecutarlo en local

Requiere Node.js 22.

```bash
npm install
npm install --prefix frontend
cp .env.example .env          # Llena JWT_SECRET y ADMIN_PASSWORD
```

Genera `JWT_SECRET` con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Necesitas un MongoDB al que apunte `MONGODB_URI`: tu instalación local, MongoDB Atlas o, sin instalar nada, `npm run db:local` en otra terminal (la primera vez descarga unos 780 MB).

```bash
npm run seed       # Admin y 8 lotes de ejemplo; no borra nada si ya existen
npm run build      # Compila React en frontend/dist
npm start          # http://localhost:3000 (API y frontend)
```

Para desarrollar el frontend con recarga en caliente: `npm run dev` (API en el 3000) y en otra terminal `npm run dev:front` (React en http://localhost:5173, que reenvía `/api` al 3000).

## Pruebas

```bash
npm test               # Backend con Jest (MongoDB temporal en memoria, nunca tu base)
npm run test:ci        # Igual, con reporte de cobertura
npm run test:front     # Frontend con Vitest y Testing Library
npm run e2e            # Recorrido completo en Chromium (ver abajo)
```

`npm run e2e` necesita la app corriendo y una cuenta admin de prueba en variables de entorno:

```bash
E2E_URL=http://localhost:3000 E2E_ADMIN_CORREO=... E2E_ADMIN_PASSWORD=... npm run e2e
```

Crea una cuenta y un lote de prueba, los elimina al terminar, guarda capturas en `docs/capturas/final/` y el resultado en `docs/pruebas/e2e-resultados.json`.

## API externa: tipo de cambio

`GET /api/tipo-cambio` consulta [Frankfurter](https://frankfurter.dev) (tasas de referencia del Banco Central Europeo, sin clave ni registro) y devuelve cuánto vale un peso en dólares, euros y yenes, las monedas de los compradores de la finca. El backend hace de intermediario para:

- guardar la respuesta 60 minutos y no consultar en cada visita;
- validar la forma de los datos antes de usarlos;
- responder 504 si la API tarda más de 5 s y 502 si falla, con un mensaje claro;
- usar la última respuesta conocida si la API cae, marcada como `desactualizado`.

El frontend la usa en tres lugares: el valor del inventario en USD, la tabla de monedas del detalle de cada lote y el cotizador.

## Despliegue en la nube (Vercel + MongoDB Atlas)

1. **Atlas:** clúster gratuito M0, un usuario de base de datos y `0.0.0.0/0` en *Network Access* (las IP de Vercel cambian). Cadena de conexión con el nombre de la base: `mongodb+srv://USUARIO:CLAVE@cluster.mongodb.net/finca_lotes`.
2. **Vercel:** importa el repositorio y define `MONGODB_URI` y `JWT_SECRET` en *Settings → Environment Variables*. `vercel.json` indica cómo instalar, compilar React (`frontend/dist`) y redirigir `/api/*` a la función. Cada push a `main` vuelve a desplegar.
3. **Datos iniciales:** con `MONGODB_URI` de tu `.env` apuntando a Atlas, corre `npm run seed` con una `ADMIN_PASSWORD` larga.

`TIPO_CAMBIO_URL` y `TIPO_CAMBIO_CACHE_MIN` son opcionales. Ningún secreto vive en el código: `.env` está en `.gitignore`.

Alternativas: `render.yaml` (Render, *New → Blueprint*) y `Dockerfile` (`docker build -t finca-lotes .` y `docker run -p 3000:3000 --env-file .env finca-lotes`).

## Documentación de la API

Consulta [docs/API.md](docs/API.md). Para Postman, importa [la colección](docs/finca-lotes.postman_collection.json): al iniciar sesión guarda el token automáticamente.
