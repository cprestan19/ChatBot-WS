// Script para crear un vendedor admin — ejecutar con: node scripts/crear-admin.js
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const NOMBRE = 'Admin Principal';
const EMAIL = 'admin@chatbot.com';
const PASSWORD = 'admin123';
const TIENDA_ID = 1;

async function main() {
  try {
    const hash = await bcrypt.hash(PASSWORD, 10);
    const result = await pool.query(
      `INSERT INTO vendedores (tienda_id, nombre, email, password, rol)
       VALUES ($1, $2, $3, $4, 'admin')
       ON CONFLICT (email) DO UPDATE SET password = $4, nombre = $2
       RETURNING id, nombre, email, rol`,
      [TIENDA_ID, NOMBRE, EMAIL, hash]
    );
    console.log('Admin creado/actualizado:', result.rows[0]);
    console.log(`\nCredenciales:\n  Email: ${EMAIL}\n  Password: ${PASSWORD}`);
    process.exit(0);
  } catch (err) {
    console.error('Error creando admin:', err.message);
    process.exit(1);
  }
}

main();
