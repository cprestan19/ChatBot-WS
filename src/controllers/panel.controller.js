// Controlador del panel de vendedores — API REST protegida con JWT
const pool = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  enviarCuentaBancaria,
  confirmarPago,
  enviarMensajeVendedor,
} = require('../services/chatbot.service');
const { registrarLog } = require('./config.controller');

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y password son requeridos' });
    }

    const result = await pool.query(
      'SELECT * FROM vendedores WHERE email = $1 AND activo = TRUE',
      [email]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const vendedor = result.rows[0];
    const valido = await bcrypt.compare(password, vendedor.password);
    if (!valido) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: vendedor.id, tienda_id: vendedor.tienda_id, rol: vendedor.rol, nombre: vendedor.nombre },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    await registrarLog(req, 'login', `Login de ${vendedor.nombre} (${vendedor.email})`);

    res.json({
      token,
      vendedor: {
        id: vendedor.id,
        nombre: vendedor.nombre,
        email: vendedor.email,
        rol: vendedor.rol,
        tienda_id: vendedor.tienda_id,
      },
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function stats(req, res) {
  try {
    const filtroTienda = ['admin', 'sysadmin'].includes(req.vendedor.rol) ? '' : 'AND c.tienda_id = $1';
    const params = ['admin', 'sysadmin'].includes(req.vendedor.rol) ? [] : [req.vendedor.tienda_id];

    const enAtencion = await pool.query(
      `SELECT COUNT(*) FROM conversaciones c WHERE c.estado IN ('en_atencion','fotos_recibidas') ${filtroTienda}`,
      params
    );

    const pagoPendiente = await pool.query(
      `SELECT COUNT(*) FROM conversaciones c WHERE c.estado = 'pago_pendiente' ${filtroTienda}`,
      params
    );

    const hoy = await pool.query(
      `SELECT COUNT(*) FROM conversaciones c WHERE c.creada_en::date = CURRENT_DATE ${filtroTienda}`,
      params
    );

    res.json({
      en_atencion: parseInt(enAtencion.rows[0].count, 10),
      pago_pendiente: parseInt(pagoPendiente.rows[0].count, 10),
      total_hoy: parseInt(hoy.rows[0].count, 10),
    });
  } catch (err) {
    console.error('Error en stats:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function conversaciones(req, res) {
  try {
    const esAdmin = ['admin', 'sysadmin'].includes(req.vendedor.rol);
    const query = esAdmin
      ? `SELECT c.*, cl.telefono, cl.nombre AS cliente_nombre, t.nombre AS tienda_nombre
         FROM conversaciones c
         JOIN clientes cl ON cl.id = c.cliente_id
         LEFT JOIN tiendas t ON t.id = c.tienda_id
         WHERE c.estado != 'cerrado'
         ORDER BY c.actualizada DESC`
      : `SELECT c.*, cl.telefono, cl.nombre AS cliente_nombre, t.nombre AS tienda_nombre
         FROM conversaciones c
         JOIN clientes cl ON cl.id = c.cliente_id
         LEFT JOIN tiendas t ON t.id = c.tienda_id
         WHERE c.tienda_id = $1 AND c.estado != 'cerrado'
         ORDER BY c.actualizada DESC`;

    const params = esAdmin ? [] : [req.vendedor.tienda_id];
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error en conversaciones:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function mensajes(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM mensajes WHERE conv_id = $1 ORDER BY enviado_en ASC',
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error en mensajes:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function enviarCuenta(req, res) {
  try {
    const { id } = req.params;
    const { descripcion, valor } = req.body;
    if (!descripcion || !valor) {
      return res.status(400).json({ error: 'Descripción y valor son requeridos' });
    }
    await enviarCuentaBancaria(parseInt(id, 10), descripcion, valor);
    await registrarLog(req, 'enviar_cuenta', `Cuenta bancaria enviada - $${valor}`, parseInt(id, 10));
    if (global.io) {
      global.io.to(`tienda-${req.vendedor.tienda_id}`).emit('estado-actualizado', { convId: parseInt(id, 10), estado: 'cuenta_enviada' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en enviarCuenta:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function confirmarPagoCtrl(req, res) {
  try {
    const { id } = req.params;
    const { guia, transportadora } = req.body;
    await confirmarPago(parseInt(id, 10), guia, transportadora);
    await registrarLog(req, 'confirmar_pago', `Pago confirmado${guia ? ' - Guía: ' + guia : ''}`, parseInt(id, 10));
    if (global.io) {
      global.io.to(`tienda-${req.vendedor.tienda_id}`).emit('estado-actualizado', { convId: parseInt(id, 10), estado: 'pago_confirmado' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en confirmarPago:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function enviarMensaje(req, res) {
  try {
    const { id } = req.params;
    const { texto } = req.body;
    if (!texto) {
      return res.status(400).json({ error: 'El texto es requerido' });
    }
    const mensaje = await enviarMensajeVendedor(parseInt(id, 10), texto);
    await registrarLog(req, 'enviar_mensaje', `Mensaje enviado a conv ${id}`, parseInt(id, 10));
    if (global.io) {
      const conv = await pool.query('SELECT tienda_id FROM conversaciones WHERE id = $1', [id]);
      if (conv.rows.length > 0) {
        global.io.to(`tienda-${conv.rows[0].tienda_id}`).emit('nuevo-mensaje', {
          convId: parseInt(id, 10),
          mensaje,
        });
      }
    }
    res.json({ ok: true, mensaje });
  } catch (err) {
    console.error('Error en enviarMensaje:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

module.exports = {
  login,
  stats,
  conversaciones,
  mensajes,
  enviarCuenta,
  confirmarPagoCtrl,
  enviarMensaje,
};
