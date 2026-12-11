# Sistema de Gestión de Citas

Stack: Node.js + Express | React | PostgreSQL

## Inicio Rápido

```bash
# Levantar todos los servicios
docker-compose up -d

# Sin Docker: Backend
cd backend && npm install && npm run dev

# Sin Docker: Frontend  
cd frontend && npm install && npm start
```

## Endpoints Principales

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/appointments` | Crear cita (valida solapamiento) |
| GET | `/api/appointments/slots` | Obtener slots disponibles |
| GET | `/api/appointments` | Listar todas las citas |
| PATCH | `/api/appointments/:id/status` | Actualizar estado |
| GET | `/api/specialists` | Listar especialistas |
| GET | `/api/services` | Listar servicios y sus duraciones |

## Lógica de Validación (Regla de Oro)

El endpoint POST `/appointments` verifica solapamiento con función SQL:

```sql
-- Solapamiento: si inicia antes de que termine OTRA y termina después de que inicie OTRA
(start_time < p_end_time AND end_time > p_start_time)
```

Evita cruces de horarios para el mismo especialista. ✅

## Estados de Citas

- `pending` → `confirmed` → `completed`
- `no_show` (no asistió)
- `cancelled` (cancelada)

## Manejo de Fechas

Las citas usan `TIMESTAMP` sin zona y representan la **hora local de la clínica**. La API recibe y devuelve fechas en formato `YYYY-MM-DDTHH:mm:ss`, sin offset `Z`, para evitar desplazamientos por la zona horaria del servidor.

## Estructura del Proyecto

```
├── backend/
│   ├── src/
│   │   ├── controllers/   # Lógica de endpoints
│   │   ├── models/        # Consultas a BD
│   │   ├── routes/        # Definición de rutas
│   │   └── db/
│   │       └── init.sql   # Schema + funciones SQL
│   └── Dockerfile
├── frontend/
│   └── src/
│       ├── components/    # Calendar, Form
│       └── context/       # Estado global
└── docker-compose.yml
```