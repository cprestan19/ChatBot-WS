# ChatBot WS

Sistema de ventas por WhatsApp para retail. Bot automatizado + panel web para vendedores, usando Twilio WhatsApp API.

## Stack

- **Backend**: Node.js + Express + Socket.io
- **Frontend**: React (Vite) — todo en `panel/src/App.jsx`
- **Base de datos**: PostgreSQL
- **Mensajería**: Twilio WhatsApp Sandbox
- **Estilos**: Inline CSS (objeto `estilos` en App.jsx)

## Estructura

```
src/
  index.js              — Servidor Express + Socket.io
  db.js                 — Pool PostgreSQL
  schema.sql            — Esquema de BD
  routes/index.js       — Definición de rutas
  controllers/
    webhook.controller.js   — Webhook de Twilio
    panel.controller.js     — API del panel (login, conversaciones, mensajes)
    config.controller.js    — CRUD vendedores, cuentas, tiendas, logs
  services/
    chatbot.service.js      — Motor del chatbot (máquina de estados)
  middleware/
    auth.middleware.js      — JWT auth
    role.middleware.js      — Control de roles (requireRole)
panel/
  src/App.jsx           — Todo el frontend (login, chat, configuración)
scripts/
  crear-admin.js        — Crear usuario admin
  crear-sysadmin.js     — Crear usuario sysadmin
  crear-vendedores.js   — Crear vendedores de ejemplo
```

## Roles

- **sysadmin**: acceso total, entra a configuración, ve todas las tiendas
- **admin**: supervisor, ve todas las tiendas, NO accede a configuración
- **vendedor**: solo ve su tienda asignada

## Cuentas bancarias

Las cuentas son únicas y se asignan a tiendas mediante la tabla `cuenta_tienda` (muchos a muchos). No se repiten por tienda.

## Comandos

```bash
npm run dev          # Backend (puerto 3000)
cd panel && npm run dev  # Frontend (puerto 5173)
```

## Variables de entorno

Ver `.env.example` para la lista completa. Requiere: Twilio (SID, Token, número), PostgreSQL, JWT_SECRET.

## Desarrollo local

1. PostgreSQL corriendo con BD `chatbot_ws`
2. ngrok apuntando al puerto 3000
3. URL de ngrok configurada en Twilio Sandbox → `https://URL/webhook` (POST)
