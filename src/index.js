// Servidor principal — Express + Socket.io + rutas
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const routes = require('./routes');
const pool = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

global.io = io;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(routes);

io.on('connection', (socket) => {
  console.log('Socket conectado:', socket.id);

  socket.on('unirse-tienda', (tiendaId) => {
    socket.join(`tienda-${tiendaId}`);
    console.log(`Socket ${socket.id} se unió a tienda-${tiendaId}`);
  });

  socket.on('unirse-todas', async () => {
    const { rows } = await pool.query('SELECT id FROM tiendas WHERE activa = TRUE');
    for (const t of rows) {
      socket.join(`tienda-${t.id}`);
    }
    console.log(`Socket ${socket.id} se unió a todas las tiendas`);
  });

  socket.on('disconnect', () => {
    console.log('Socket desconectado:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
