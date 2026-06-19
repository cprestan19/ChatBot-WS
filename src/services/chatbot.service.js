// Motor del chatbot — máquina de estados para el flujo de venta por WhatsApp
const pool = require('../db');
const twilio = require('twilio');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

async function enviarWhatsApp(to, body) {
  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_NUMBER,
    to,
    body,
  });
}

async function obtenerOCrearCliente(telefono) {
  const existe = await pool.query('SELECT * FROM clientes WHERE telefono = $1', [telefono]);
  if (existe.rows.length > 0) return existe.rows[0];

  const nuevo = await pool.query(
    'INSERT INTO clientes (telefono) VALUES ($1) RETURNING *',
    [telefono]
  );
  return nuevo.rows[0];
}

async function obtenerConversacionActiva(clienteId) {
  const res = await pool.query(
    `SELECT * FROM conversaciones
     WHERE cliente_id = $1 AND estado NOT IN ('cerrado')
     ORDER BY creada_en DESC LIMIT 1`,
    [clienteId]
  );
  return res.rows[0] || null;
}

async function crearConversacion(clienteId) {
  const res = await pool.query(
    'INSERT INTO conversaciones (cliente_id, estado) VALUES ($1, $2) RETURNING *',
    [clienteId, 'nuevo']
  );
  return res.rows[0];
}

async function actualizarEstado(convId, estado) {
  await pool.query(
    'UPDATE conversaciones SET estado = $1, actualizada = NOW() WHERE id = $2',
    [estado, convId]
  );
}

async function guardarMensaje(convId, direccion, tipo, contenido, mediaUrl, twilioSid) {
  const res = await pool.query(
    `INSERT INTO mensajes (conv_id, direccion, tipo, contenido, media_url, twilio_sid)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [convId, direccion, tipo, contenido, mediaUrl, twilioSid]
  );
  return res.rows[0];
}

async function menuTiendas() {
  const res = await pool.query(
    `SELECT id, nombre, ciudad FROM tiendas WHERE activa = TRUE
     ORDER BY CASE ciudad WHEN 'Bogotá' THEN 1 WHEN 'Cali' THEN 2 WHEN 'Medellin' THEN 3 ELSE 4 END, nombre`
  );
  const tiendas = res.rows;
  const porCiudad = {};
  for (const t of tiendas) {
    if (!porCiudad[t.ciudad]) porCiudad[t.ciudad] = [];
    porCiudad[t.ciudad].push(t);
  }

  let texto = '¡Hola! Bienvenido a nuestra tienda. 🛍️\n\nElige la tienda donde deseas comprar:\n\n';
  for (const [ciudad, lista] of Object.entries(porCiudad)) {
    texto += `📍 *${ciudad}*\n`;
    for (const t of lista) {
      texto += `  ${t.id}. ${t.nombre}\n`;
    }
    texto += '\n';
  }
  texto += 'Responde con el *número* de la tienda.';
  return texto;
}

async function asignarVendedor(tiendaId) {
  const res = await pool.query(
    'SELECT id FROM vendedores WHERE tienda_id = $1 AND activo = TRUE ORDER BY RANDOM() LIMIT 1',
    [tiendaId]
  );
  return res.rows[0]?.id || null;
}

async function procesarMensaje({ from, body, mediaUrl, twilioSid }) {
  try {
    const cliente = await obtenerOCrearCliente(from);
    let conv = await obtenerConversacionActiva(cliente.id);

    if (!conv) {
      conv = await crearConversacion(cliente.id);
      const menu = await menuTiendas();
      await enviarWhatsApp(from, menu);
      await actualizarEstado(conv.id, 'eligiendo_tienda');
      return;
    }

    const tieneMedia = !!mediaUrl;
    const tipo = tieneMedia ? 'imagen' : 'texto';
    const mensaje = await guardarMensaje(conv.id, 'entrada', tipo, body, mediaUrl, twilioSid);

    switch (conv.estado) {
      case 'nuevo': {
        const menu = await menuTiendas();
        await enviarWhatsApp(from, menu);
        await actualizarEstado(conv.id, 'eligiendo_tienda');
        break;
      }

      case 'eligiendo_tienda': {
        const num = parseInt(body?.trim(), 10);
        if (isNaN(num)) {
          await enviarWhatsApp(from, 'Por favor responde con el *número* de la tienda.');
          return;
        }
        const tienda = await pool.query('SELECT * FROM tiendas WHERE id = $1 AND activa = TRUE', [num]);
        if (tienda.rows.length === 0) {
          await enviarWhatsApp(from, 'Ese número no corresponde a ninguna tienda. Intenta de nuevo.');
          return;
        }
        const vendedorId = await asignarVendedor(num);
        await pool.query(
          'UPDATE conversaciones SET tienda_id = $1, vendedor_id = $2, estado = $3, actualizada = NOW() WHERE id = $4',
          [num, vendedorId, 'en_atencion', conv.id]
        );
        const t = tienda.rows[0];
        let respuesta = `¡Genial! Te conectamos con *${t.nombre}* (${t.ciudad}).`;
        if (vendedorId) {
          respuesta += '\n\nUn vendedor te atenderá en breve. Mientras tanto, envíanos las *fotos de los productos* que te interesan. 📸';
        } else {
          respuesta += '\n\nEn este momento no hay vendedores disponibles, pero déjanos tus fotos y te responderemos pronto. 📸';
        }
        await enviarWhatsApp(from, respuesta);

        if (global.io) {
          global.io.to(`tienda-${num}`).emit('nueva-conversacion', { convId: conv.id, clienteTelefono: from });
        }
        break;
      }

      case 'en_atencion':
      case 'fotos_recibidas': {
        if (tieneMedia) {
          await actualizarEstado(conv.id, 'fotos_recibidas');
          if (global.io) {
            global.io.to(`tienda-${conv.tienda_id}`).emit('nueva-foto', {
              convId: conv.id,
              mensaje,
            });
          }
          await enviarWhatsApp(from, '📷 ¡Foto recibida! Puedes seguir enviando más. Tu vendedor las revisará.');
        } else {
          if (global.io) {
            global.io.to(`tienda-${conv.tienda_id}`).emit('nuevo-mensaje', {
              convId: conv.id,
              mensaje,
            });
          }
        }
        break;
      }

      case 'cuenta_enviada':
      case 'pago_pendiente': {
        if (tieneMedia) {
          await actualizarEstado(conv.id, 'pago_pendiente');
          await pool.query(
            `UPDATE pedidos SET comprobante_url = $1, estado = 'pago_pendiente', actualizado_en = NOW()
             WHERE conv_id = $2 AND estado != 'pago_confirmado'`,
            [mediaUrl, conv.id]
          );
          if (global.io) {
            global.io.to(`tienda-${conv.tienda_id}`).emit('comprobante-recibido', {
              convId: conv.id,
              mediaUrl,
              mensaje,
            });
          }
          await enviarWhatsApp(from, '✅ ¡Comprobante recibido! Nuestro equipo verificará el pago y te confirmaremos pronto.');
        } else {
          if (global.io) {
            global.io.to(`tienda-${conv.tienda_id}`).emit('nuevo-mensaje', {
              convId: conv.id,
              mensaje,
            });
          }
        }
        break;
      }

      case 'pago_confirmado':
      case 'cerrado': {
        conv = await crearConversacion(cliente.id);
        const menu = await menuTiendas();
        await enviarWhatsApp(from, 'Tu pedido anterior ya fue procesado.\n\n' + menu);
        await actualizarEstado(conv.id, 'eligiendo_tienda');
        break;
      }

      default: {
        const menu = await menuTiendas();
        await enviarWhatsApp(from, menu);
        await actualizarEstado(conv.id, 'eligiendo_tienda');
      }
    }
  } catch (err) {
    console.error('Error procesando mensaje:', err);
  }
}

async function enviarCuentaBancaria(convId, descripcion, valor) {
  const conv = await pool.query('SELECT * FROM conversaciones WHERE id = $1', [convId]);
  if (conv.rows.length === 0) throw new Error('Conversación no encontrada');
  const c = conv.rows[0];

  const cuentas = await pool.query(
    `SELECT cb.* FROM cuentas_bancarias cb
     JOIN cuenta_tienda ct ON ct.cuenta_id = cb.id
     WHERE ct.tienda_id = $1 AND cb.activa = TRUE`,
    [c.tienda_id]
  );

  const cliente = await pool.query('SELECT * FROM clientes WHERE id = $1', [c.cliente_id]);
  const telefono = cliente.rows[0].telefono;

  let texto = `📋 *Detalle de tu pedido:*\n${descripcion}\n\n💰 *Valor total:* $${Number(valor).toLocaleString('es-CO')}\n\n🏦 *Datos para el pago:*\n`;

  for (const cuenta of cuentas.rows) {
    texto += `\n• ${cuenta.banco} — ${cuenta.tipo_cuenta} ${cuenta.numero}\n  Titular: ${cuenta.titular}\n`;
  }

  texto += '\nUna vez realices el pago, envíanos la *foto del comprobante* por aquí. 📸';

  await enviarWhatsApp(`whatsapp:${telefono}`, texto);
  await actualizarEstado(convId, 'cuenta_enviada');

  await pool.query(
    `INSERT INTO pedidos (conv_id, cliente_id, tienda_id, descripcion, valor, banco_nombre, banco_cuenta, banco_tipo, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'cuenta_enviada')`,
    [convId, c.cliente_id, c.tienda_id, descripcion, valor,
     cuentas.rows[0]?.banco, cuentas.rows[0]?.numero, cuentas.rows[0]?.tipo_cuenta]
  );

  await guardarMensaje(convId, 'salida', 'texto', texto, null, null);
}

async function confirmarPago(convId, guia, transportadora) {
  const conv = await pool.query('SELECT * FROM conversaciones WHERE id = $1', [convId]);
  if (conv.rows.length === 0) throw new Error('Conversación no encontrada');
  const c = conv.rows[0];

  await pool.query(
    `UPDATE pedidos SET estado = 'pago_confirmado', guia_envio = $1, transportadora = $2, actualizado_en = NOW()
     WHERE conv_id = $3 AND estado = 'pago_pendiente'`,
    [guia, transportadora, convId]
  );

  await actualizarEstado(convId, 'pago_confirmado');

  const cliente = await pool.query('SELECT * FROM clientes WHERE id = $1', [c.cliente_id]);
  const telefono = cliente.rows[0].telefono;

  let texto = '✅ *¡Pago confirmado!* Tu pedido ha sido aprobado.';
  if (guia) {
    texto += `\n\n📦 *Guía de envío:* ${guia}`;
    if (transportadora) texto += `\n🚚 *Transportadora:* ${transportadora}`;
  }
  texto += '\n\n¡Gracias por tu compra! 🎉';

  await enviarWhatsApp(`whatsapp:${telefono}`, texto);
  await guardarMensaje(convId, 'salida', 'texto', texto, null, null);
}

async function enviarMensajeVendedor(convId, texto) {
  const conv = await pool.query('SELECT * FROM conversaciones WHERE id = $1', [convId]);
  if (conv.rows.length === 0) throw new Error('Conversación no encontrada');
  const c = conv.rows[0];

  const cliente = await pool.query('SELECT * FROM clientes WHERE id = $1', [c.cliente_id]);
  const telefono = cliente.rows[0].telefono;

  await enviarWhatsApp(`whatsapp:${telefono}`, texto);
  const mensaje = await guardarMensaje(convId, 'salida', 'texto', texto, null, null);
  return mensaje;
}

module.exports = {
  procesarMensaje,
  enviarCuentaBancaria,
  confirmarPago,
  enviarMensajeVendedor,
};
