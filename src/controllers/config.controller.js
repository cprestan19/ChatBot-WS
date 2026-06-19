const pool = require('../db');
const bcrypt = require('bcryptjs');

// ── Vendedores ──

async function listarVendedores(req, res) {
  try {
    const result = await pool.query(
      `SELECT v.id, v.nombre, v.email, v.rol, v.activo, v.tienda_id, t.nombre AS tienda_nombre
       FROM vendedores v
       LEFT JOIN tiendas t ON t.id = v.tienda_id
       ORDER BY v.nombre`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error listando vendedores:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function crearVendedor(req, res) {
  try {
    const { nombre, email, password, tienda_id, rol } = req.body;
    if (!nombre || !email || !password || !tienda_id || !rol) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    if (!['sysadmin', 'admin', 'vendedor'].includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO vendedores (nombre, email, password, tienda_id, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre, email, tienda_id, rol, activo`,
      [nombre, email, hash, tienda_id, rol]
    );
    await registrarLog(req, 'crear_vendedor', `Vendedor ${nombre} (${email}) creado con rol ${rol}`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'El email ya está registrado' });
    }
    console.error('Error creando vendedor:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function editarVendedor(req, res) {
  try {
    const { id } = req.params;
    const { nombre, email, tienda_id, rol, password } = req.body;
    if (!nombre || !email || !tienda_id || !rol) {
      return res.status(400).json({ error: 'Nombre, email, tienda y rol son requeridos' });
    }
    if (!['sysadmin', 'admin', 'vendedor'].includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }

    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE vendedores SET nombre=$1, email=$2, tienda_id=$3, rol=$4, password=$5 WHERE id=$6',
        [nombre, email, tienda_id, rol, hash, id]
      );
    } else {
      await pool.query(
        'UPDATE vendedores SET nombre=$1, email=$2, tienda_id=$3, rol=$4 WHERE id=$5',
        [nombre, email, tienda_id, rol, id]
      );
    }

    await registrarLog(req, 'editar_vendedor', `Vendedor ID ${id} editado: ${nombre} (${email})`);
    const result = await pool.query(
      `SELECT v.id, v.nombre, v.email, v.rol, v.activo, v.tienda_id, t.nombre AS tienda_nombre
       FROM vendedores v LEFT JOIN tiendas t ON t.id = v.tienda_id WHERE v.id = $1`,
      [id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'El email ya está registrado' });
    }
    console.error('Error editando vendedor:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function toggleVendedor(req, res) {
  try {
    const { id } = req.params;
    if (req.vendedor.id === parseInt(id, 10)) {
      return res.status(400).json({ error: 'No puedes desactivarte a ti mismo' });
    }
    const result = await pool.query(
      'UPDATE vendedores SET activo = NOT activo WHERE id = $1 RETURNING id, nombre, activo',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vendedor no encontrado' });
    }
    await registrarLog(req, 'toggle_vendedor', `Vendedor ${result.rows[0].nombre} ${result.rows[0].activo ? 'activado' : 'desactivado'}`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error toggling vendedor:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

// ── Tiendas ──

async function listarTiendas(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, nombre, ciudad, direccion FROM tiendas WHERE activa = TRUE ORDER BY ciudad, nombre'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error listando tiendas:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function crearTienda(req, res) {
  try {
    const { nombre, ciudad, direccion } = req.body;
    if (!nombre || !ciudad || !direccion) {
      return res.status(400).json({ error: 'Nombre, ciudad y dirección son requeridos' });
    }
    const result = await pool.query(
      'INSERT INTO tiendas (nombre, ciudad, direccion) VALUES ($1, $2, $3) RETURNING *',
      [nombre, ciudad, direccion]
    );
    await registrarLog(req, 'crear_tienda', `Tienda ${nombre} (${ciudad}) creada`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creando tienda:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function editarTienda(req, res) {
  try {
    const { id } = req.params;
    const { nombre, ciudad, direccion } = req.body;
    if (!nombre || !ciudad || !direccion) {
      return res.status(400).json({ error: 'Nombre, ciudad y dirección son requeridos' });
    }
    const result = await pool.query(
      'UPDATE tiendas SET nombre=$1, ciudad=$2, direccion=$3 WHERE id=$4 RETURNING *',
      [nombre, ciudad, direccion, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tienda no encontrada' });
    }
    await registrarLog(req, 'editar_tienda', `Tienda ID ${id} editada: ${nombre} (${ciudad})`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error editando tienda:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

// ── Cuentas Bancarias con asignación de tiendas ──

async function listarCuentas(req, res) {
  try {
    const result = await pool.query(
      'SELECT * FROM cuentas_bancarias ORDER BY banco'
    );
    const cuentas = result.rows;

    for (const cuenta of cuentas) {
      const tiendas = await pool.query(
        `SELECT t.id, t.nombre, t.ciudad FROM cuenta_tienda ct
         JOIN tiendas t ON t.id = ct.tienda_id
         WHERE ct.cuenta_id = $1 ORDER BY t.ciudad, t.nombre`,
        [cuenta.id]
      );
      cuenta.tiendas = tiendas.rows;
    }

    res.json(cuentas);
  } catch (err) {
    console.error('Error listando cuentas:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function crearCuenta(req, res) {
  try {
    const { banco, tipo_cuenta, numero, titular, tienda_ids } = req.body;
    if (!banco || !tipo_cuenta || !numero || !titular) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    const result = await pool.query(
      `INSERT INTO cuentas_bancarias (banco, tipo_cuenta, numero, titular)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [banco, tipo_cuenta, numero, titular]
    );
    const cuenta = result.rows[0];

    if (tienda_ids && tienda_ids.length > 0) {
      for (const tid of tienda_ids) {
        await pool.query(
          'INSERT INTO cuenta_tienda (cuenta_id, tienda_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [cuenta.id, tid]
        );
      }
    }

    await registrarLog(req, 'crear_cuenta', `Cuenta ${banco} ${tipo_cuenta} ${numero} creada`);
    res.status(201).json(cuenta);
  } catch (err) {
    console.error('Error creando cuenta:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function editarCuenta(req, res) {
  try {
    const { id } = req.params;
    const { banco, tipo_cuenta, numero, titular, tienda_ids } = req.body;
    if (!banco || !tipo_cuenta || !numero || !titular) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    const result = await pool.query(
      `UPDATE cuentas_bancarias SET banco=$1, tipo_cuenta=$2, numero=$3, titular=$4
       WHERE id=$5 RETURNING *`,
      [banco, tipo_cuenta, numero, titular, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cuenta no encontrada' });
    }

    await pool.query('DELETE FROM cuenta_tienda WHERE cuenta_id = $1', [id]);
    if (tienda_ids && tienda_ids.length > 0) {
      for (const tid of tienda_ids) {
        await pool.query(
          'INSERT INTO cuenta_tienda (cuenta_id, tienda_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, tid]
        );
      }
    }

    await registrarLog(req, 'editar_cuenta', `Cuenta ID ${id} editada: ${banco} ${tipo_cuenta} ${numero}`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error editando cuenta:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function toggleCuenta(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE cuentas_bancarias SET activa = NOT activa WHERE id = $1 RETURNING *',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cuenta no encontrada' });
    }
    await registrarLog(req, 'toggle_cuenta', `Cuenta ${result.rows[0].banco} ${result.rows[0].activa ? 'activada' : 'desactivada'}`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error toggling cuenta:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

async function eliminarCuenta(req, res) {
  try {
    const { id } = req.params;
    const cuenta = await pool.query('SELECT * FROM cuentas_bancarias WHERE id = $1', [id]);
    if (cuenta.rows.length === 0) {
      return res.status(404).json({ error: 'Cuenta no encontrada' });
    }
    await pool.query('DELETE FROM cuenta_tienda WHERE cuenta_id = $1', [id]);
    await pool.query('DELETE FROM cuentas_bancarias WHERE id = $1', [id]);
    await registrarLog(req, 'eliminar_cuenta', `Cuenta ${cuenta.rows[0].banco} ${cuenta.rows[0].numero} eliminada`);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error eliminando cuenta:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

// ── Logs ──

function getClientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'desconocida';
}

async function registrarLog(req, accion, detalle, convId) {
  try {
    const ip = getClientIp(req);
    await pool.query(
      `INSERT INTO logs (ip, usuario_id, usuario_nombre, accion, detalle, conv_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [ip, req.vendedor?.id, req.vendedor?.nombre, accion, detalle, convId || null]
    );
  } catch (err) {
    console.error('Error registrando log:', err);
  }
}

async function listarLogs(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM logs ORDER BY fecha DESC LIMIT 200`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error listando logs:', err);
    res.status(500).json({ error: 'Error interno' });
  }
}

module.exports = {
  listarVendedores,
  crearVendedor,
  editarVendedor,
  toggleVendedor,
  listarTiendas,
  crearTienda,
  editarTienda,
  listarCuentas,
  crearCuenta,
  editarCuenta,
  toggleCuenta,
  eliminarCuenta,
  listarLogs,
  registrarLog,
};
