# Guion del video demostrativo (6 a 8 minutos)

Graba la pantalla con https://finca-lotes.vercel.app abierta. Ten a mano una cuenta admin y crea una de operador durante el video. No muestres el archivo `.env` ni escribas contraseñas a la vista (usa el botón "Mostrar" solo si la contraseña es de prueba).

| Min. | Qué mostrar | Qué decir |
|---|---|---|
| 0:00 | Portada del reporte o el README | Nombre, matrícula y el problema: la finca no sabía cuánto café tenía ni cuánto valía en otras monedas. |
| 0:30 | VS Code: carpetas `backend/` y `frontend/src/` | Arquitectura: React con React Router, Express con rutas, middleware, controladores y modelos, MongoDB Atlas y la API de Frankfurter. Partió del avance (etiqueta `avance-reto`). |
| 1:30 | Inventario sin sesión | Consulta pública: resumen, valor en USD con el tipo de cambio de hoy, sin botones de edición. |
| 2:00 | Filtros: Vendido, Ordenar por precio, búsqueda, página 2 | Filtros y paginación del lado del servidor; se ven en la URL. |
| 2:45 | Abrir /cotizador sin sesión | La ruta protegida manda al login. |
| 3:00 | Registro de una cuenta nueva | Toda cuenta nueva es de operación; después de entrar regresa al cotizador. |
| 3:20 | Cotizador: lote, kilos, moneda JPY | Funcionalidad con la API externa: calcula el precio en yenes. |
| 3:50 | Inventario como operador: Nuevo lote vacío → errores; luego lote válido | Crear (POST): validación por campo desde el servidor. |
| 4:30 | Editar el lote y abrir su detalle | Actualizar (PUT) y leer (GET /lotes/:id) con su valor en USD, EUR y JPY. |
| 5:00 | Ir a /usuarios como operador | Autorización: el operador no tiene permiso (403 en la API). |
| 5:15 | Salir e iniciar como admin | El admin ve Eliminar y el menú Usuarios. |
| 5:30 | Usuarios: cambiar el rol de la cuenta nueva y eliminarla | Administración de roles; el admin no puede modificarse a sí mismo. |
| 6:00 | Eliminar el lote de prueba | Eliminar (DELETE) con confirmación. |
| 6:20 | Postman: login, GET /lotes, POST sin token (401), GET /tipo-cambio | El backend responde igual fuera de la interfaz. |
| 6:50 | Terminal: `npm test` y `npm run test:front` | 63 pruebas de backend y 35 de frontend en verde. |
| 7:20 | GitHub Actions y la URL publicada | Integración continua y despliegue en Vercel. |
