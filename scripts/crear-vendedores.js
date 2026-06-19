require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const vendedores = [
  { nombre: 'Andres Becerra', email: 'andres@chatbot.com', password: 'andres123', ciudad: 'Medellin' },
  { nombre: 'Daniel Gualdron', email: 'daniel@chatbot.com', password: 'daniel123', ciudad: 'Bogot' },
  { nombre: 'Isabella Vergara', email: 'isabella@chatbot.com', password: 'isabella123', ciudad: 'Cali' },
];

async function main() {
  try {
    for (const v of vendedores) {
      const tiendas = await pool.query(
        'SELECT id, nombre FROM tiendas WHERE ciudad LIKE $1 AND activa = TRUE ORDER BY id LIMIT 1',
        [`${v.ciudad}%`]
      );
      if (tiendas.rows.length === 0) {
        console.log(`No se encontraron tiendas para ${v.ciudad}`);
        continue;
      }
      const hash = await bcrypt.hash(v.password, 10);
      const result = await pool.query(
        `INSERT INTO vendedores (tienda_id, nombre, email, password, rol)
         VALUES ($1, $2, $3, $4, 'vendedor')
         ON CONFLICT (email) DO UPDATE SET password = $4, nombre = $2, tienda_id = $1
         RETURNING id, nombre, email, tienda_id`,
        [tiendas.rows[0].id, v.nombre, v.email, hash]
      );
      console.log(`${v.nombre} creado -> ${tiendas.rows[0].nombre}`);
      console.log(`  Email: ${v.email} | Password: ${v.password}\n`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

main();
