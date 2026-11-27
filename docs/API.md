# Referencia de la API

URL base: `https://finca-lotes.vercel.app/api` en la nube y `http://localhost:3000/api` en local. Todas las respuestas son JSON.

Las rutas protegidas piden el encabezado `Authorization: Bearer <token>`. El token se obtiene al iniciar sesión o registrarse y dura 2 horas (`JWT_EXPIRA`).

## Resumen

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/salud` | Público | Estado del servidor y de la base de datos |
| POST | `/auth/registro` | Público | Crea una cuenta con rol `operador` |
| POST | `/auth/login` | Público | Inicia sesión |
| GET | `/auth/perfil` | Con sesión | Datos del usuario actual |
| GET | `/lotes` | Público | Lista lotes con filtros y paginación |
| GET | `/lotes/resumen` | Público | Totales del inventario |
| GET | `/lotes/:id` | Público | Un lote |
| POST | `/lotes` | Con sesión | Crea un lote |
| PUT | `/lotes/:id` | Con sesión | Reemplaza los datos de un lote |
| DELETE | `/lotes/:id` | Rol `admin` | Elimina un lote |
| GET | `/usuarios` | Rol `admin` | Lista las cuentas, con búsqueda y filtro por rol |
| PATCH | `/usuarios/:id/rol` | Rol `admin` | Cambia el rol de otra cuenta |
| DELETE | `/usuarios/:id` | Rol `admin` | Elimina otra cuenta |
| GET | `/tipo-cambio` | Público | Tipo de cambio de MXN a USD, EUR y JPY (API externa Frankfurter) |

## Autenticación

### POST /auth/registro

```json
{ "nombre": "Ana López", "correo": "ana@montenublado.mx", "password": "cafe-de-altura-2026" }
```

La contraseña lleva de 8 a 72 caracteres. Responde `201`:

```json
{
  "token": "eyJhbGciOi...",
  "usuario": { "id": "66f...", "nombre": "Ana López", "correo": "ana@montenublado.mx", "rol": "operador" }
}
```

Si el correo ya existe, responde `409`.

### POST /auth/login

```json
{ "correo": "ana@montenublado.mx", "password": "cafe-de-altura-2026" }
```

Responde `200` con la misma forma que el registro, o `401` si las credenciales son incorrectas. Permite 30 intentos cada 15 minutos por IP (compartidos con el registro); después responde `429`.

### GET /auth/perfil

Responde `200` con `{ "usuario": { ... } }`.

## Lotes

### Campos

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `codigo` | texto | Sí | Formato `MN-2026-001`; único |
| `parcela` | texto | Sí | De 2 a 60 caracteres |
| `variedad` | texto | Sí | `Typica`, `Bourbon`, `Geisha`, `Caturra` o `Marsellesa` |
| `proceso` | texto | Sí | `Lavado`, `Honey` o `Natural` |
| `estado` | texto | No | `En secado` (por defecto), `En bodega` o `Vendido` |
| `kilos` | número | Sí | Mayor o igual a 0 |
| `precioKg` | número | Sí | Mayor o igual a 0, en MXN |
| `puntaje` | número | No | De 0 a 100; sin él, el lote aún no tiene catación |
| `fechaCosecha` | fecha ISO | Sí | No puede estar en el futuro |
| `notas` | texto | No | Hasta 300 caracteres |

### GET /lotes

Parámetros opcionales:

| Parámetro | Descripción |
|---|---|
| `buscar` | Texto en código, parcela o notas, sin distinguir mayúsculas |
| `estado` | Filtra por estado |
| `variedad` | Filtra por variedad |
| `orden` | `recientes` (por defecto), `precio`, `puntaje` o `kilos`, de mayor a menor |
| `pagina` | Página, desde 1 |
| `limite` | Resultados por página, de 1 a 100; por defecto 12 |

Ejemplo: `GET /lotes?estado=En%20bodega&variedad=Geisha&orden=precio&pagina=1`

```json
{
  "lotes": [
    {
      "_id": "66f...",
      "codigo": "MN-2026-001",
      "parcela": "La Neblina",
      "variedad": "Geisha",
      "proceso": "Lavado",
      "estado": "En bodega",
      "kilos": 320,
      "precioKg": 780,
      "puntaje": 89.5,
      "fechaCosecha": "2026-02-12T00:00:00.000Z",
      "notas": "Jazmín, bergamota y durazno blanco."
    }
  ],
  "total": 1,
  "pagina": 1,
  "limite": 12,
  "paginas": 1
}
```

### GET /lotes/resumen

`kilosDisponibles` y `valorDisponible` no cuentan los lotes vendidos.

```json
{ "lotes": 8, "kilosDisponibles": 6500, "valorDisponible": 1995300, "puntajePromedio": 85.63 }
```

### GET /lotes/:id

Responde `200` con `{ "lote": { ... } }`, `404` si no existe o `400` si el id está mal formado. En `creadoPor` incluye el nombre de quien registró el lote (`{ "_id": "...", "nombre": "..." }`), nunca su correo.

### POST /lotes

Requiere sesión. Responde `201` con `{ "lote": { ... } }`, o `409` si el código ya existe.

```json
{
  "codigo": "MN-2026-009",
  "parcela": "La Neblina",
  "variedad": "Geisha",
  "proceso": "Natural",
  "estado": "En bodega",
  "kilos": 500,
  "precioKg": 600,
  "puntaje": 88.5,
  "fechaCosecha": "2026-03-20",
  "notas": "Fresa y vino tinto."
}
```

### PUT /lotes/:id

Requiere sesión. Recibe el mismo cuerpo que `POST` y reemplaza los datos: si se omite `puntaje`, se borra la catación que tuviera el lote. Responde `200` con `{ "lote": { ... } }`.

### DELETE /lotes/:id

Requiere rol `admin`. Responde `204` sin cuerpo.

## Usuarios (solo admin)

Todas las rutas piden un token de una cuenta con rol `admin`: sin token responden `401` y con una cuenta `operador`, `403`.

### GET /usuarios

Parámetros opcionales: `buscar` (texto en nombre o correo) y `rol` (`admin` u `operador`).

```json
{
  "usuarios": [
    { "id": "66f...", "nombre": "Ana López", "correo": "ana@montenublado.mx", "rol": "operador", "creadoEn": "2026-11-27T18:00:00.000Z" }
  ]
}
```

### PATCH /usuarios/:id/rol

```json
{ "rol": "admin" }
```

Responde `200` con `{ "usuario": { ... } }`. El cambio aplica desde la siguiente petición de esa cuenta, sin esperar a que su token expire. Un admin no puede cambiar su propio rol (`409`), así la finca nunca se queda sin administrador por error.

### DELETE /usuarios/:id

Responde `204`. Los lotes que haya registrado esa cuenta se conservan. Un admin no puede eliminar su propia cuenta (`409`).

## Tipo de cambio (API externa)

### GET /tipo-cambio

Consulta [Frankfurter](https://frankfurter.dev), que publica las tasas de referencia del Banco Central Europeo, y devuelve cuánto vale 1 peso mexicano en las monedas de los mercados de exportación de la finca. Parámetro opcional `monedas` (por ejemplo `?monedas=USD,EUR`); por defecto `USD,EUR,JPY`.

```json
{
  "base": "MXN",
  "fecha": "2026-11-27",
  "tasas": { "USD": 0.051251, "EUR": 0.046775, "JPY": 8.1767 },
  "fuente": "Frankfurter (tasas de referencia del Banco Central Europeo)",
  "desactualizado": false
}
```

- La respuesta se guarda 60 minutos en el servidor (`TIPO_CAMBIO_CACHE_MIN`), porque las tasas cambian una vez al día.
- Si Frankfurter tarda más de 5 segundos responde `504`; si no se puede conectar, responde con error o con datos de otra forma, `502`. Antes de usar los datos se valida que la base sea MXN y que cada tasa sea un número positivo.
- Si Frankfurter falla pero hay una respuesta anterior guardada, se devuelve esa con `"desactualizado": true` y el frontend lo avisa.
- Una moneda no soportada responde `400` sin llamar a la API externa.

## Errores

Todos los errores tienen la misma forma. Los de validación incluyen además `detalles`, con un mensaje por campo:

```json
{
  "error": "Los datos enviados no son válidos.",
  "detalles": [
    { "campo": "codigo", "mensaje": "Usa el formato MN-2026-001." },
    { "campo": "kilos", "mensaje": "Los kilos deben ser un número mayor o igual a 0." }
  ]
}
```

| Código | Significado |
|---|---|
| 400 | Datos no válidos o JSON mal formado |
| 401 | Falta el token, no es válido o expiró; o credenciales incorrectas |
| 403 | Sesión válida sin permiso suficiente, u origen bloqueado por CORS |
| 404 | La ruta, el lote o el usuario no existen |
| 409 | Código de lote o correo repetido; o un admin intenta cambiarse o eliminarse a sí mismo |
| 413 | Cuerpo de la petición demasiado grande |
| 429 | Demasiados intentos de inicio de sesión o registro |
| 500 | Error interno; el detalle solo queda en el registro del servidor |
| 502 | La API externa de tipo de cambio falló o respondió datos no válidos |
| 503 | La base de datos no está disponible (solo en Vercel) |
| 504 | La API externa de tipo de cambio tardó demasiado |
