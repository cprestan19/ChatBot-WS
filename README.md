# Chatbot WS

Sistema de ventas por WhatsApp para retail. Bot automatizado + panel web para vendedores, usando Twilio WhatsApp API.

## Requisitos

- Node.js 18+
- PostgreSQL 14+
- Cuenta de Twilio con WhatsApp Sandbox activado
- ngrok (para desarrollo local)

## Instalación

### 1. Instalar dependencias

```bash
npm install
cd panel && npm install && cd ..
```

### 2. Crear la base de datos

```sql
CREATE DATABASE chatbot_ws;
```

### 3. Ejecutar el esquema

```bash
psql -U postgres -d chatbot_ws -f src/schema.sql
```

### 4. Configurar variables de entorno

```bash
cp .env.example .env
# Editar .env con tus credenciales
```

### 5. Crear el usuario admin

```bash
node scripts/crear-admin.js
```

### 6. Iniciar el backend

```bash
npm run dev
```

### 7. Iniciar el panel web

```bash
cd panel
npm run dev
```

### 8. Configurar Twilio

1. Instalar ngrok y ejecutar:
   ```bash
   ngrok http 3000
   ```
2. Ir a [Twilio Console > WhatsApp Sandbox Settings](https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn)
3. En **When a message comes in**, pegar:
   ```
   https://TU-URL.ngrok.io/webhook
   ```
4. Escanear el QR del Sandbox de Twilio desde WhatsApp
5. Escribir **"hola"** para probar

## Endpoints API

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/webhook` | Webhook de Twilio | No |
| GET | `/health` | Health check | No |
| POST | `/api/auth/login` | Login de vendedor | No |
| GET | `/api/panel/stats` | Estadísticas del panel | JWT |
| GET | `/api/panel/conversaciones` | Lista de conversaciones activas | JWT |
| GET | `/api/panel/conversaciones/:id/mensajes` | Mensajes de una conversación | JWT |
| POST | `/api/panel/conversaciones/:id/enviar-cuenta` | Enviar datos bancarios al cliente | JWT |
| POST | `/api/panel/conversaciones/:id/confirmar-pago` | Confirmar pago recibido | JWT |
| POST | `/api/panel/conversaciones/:id/mensaje` | Enviar mensaje al cliente | JWT |

## Diagrama de estados del chatbot

```
nuevo
  │
  ▼
eligiendo_tienda ──(número inválido)──► eligiendo_tienda
  │
  │ (número válido)
  ▼
en_atencion ◄──────────────────────────┐
  │                                     │
  │ (cliente envía foto)                │
  ▼                                     │
fotos_recibidas ──(más fotos)──► fotos_recibidas
  │                                     │
  │ (vendedor envía datos bancarios)    │
  ▼                                     │
cuenta_enviada                          │
  │                                     │
  │ (cliente envía comprobante)         │
  ▼                                     │
pago_pendiente                          │
  │                                     │
  │ (vendedor confirma pago)            │
  ▼                                     │
pago_confirmado ──(nuevo mensaje)──► nuevo (nueva conversación)
  │
  ▼
cerrado
```

## Estructura del proyecto

```
├── src/
│   ├── index.js              Servidor Express + Socket.io
│   ├── db.js                 Pool de conexión PostgreSQL
│   ├── schema.sql            Esquema de BD + datos de ejemplo
│   ├── routes/index.js       Definición de rutas
│   ├── controllers/
│   │   ├── webhook.controller.js   Webhook de Twilio
│   │   └── panel.controller.js     API del panel
│   ├── services/
│   │   └── chatbot.service.js      Motor del chatbot
│   └── middleware/
│       └── auth.middleware.js      Middleware JWT
├── panel/                    Frontend React (Vite)
│   ├── src/App.jsx           Componente principal del panel
│   └── src/main.jsx          Punto de entrada
├── scripts/
│   └── crear-admin.js        Script para crear admin
└── .env.example              Variables de entorno
```
