require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const NOMBRE = 'Admin Sistema';
const EMAIL = 'sysadmin@chatbot.com';
const PASSWORD = 'sysadmin123';
const TIENDA_ID = 1;

async function main() {
  try {
    const hash = await bcrypt.hash(PASSWORD, 10);
    const result = await pool.query(
      `INSERT INTO vendedores (tienda_id, nombre, email, password, rol)
       VALUES ($1, $2, $3, $4, 'sysadmin')
       ON CONFLICT (email) DO UPDATE SET password = $4, nombre = $2, rol = 'sysadmin'
       RETURNING id, nombre, email, rol`,
      [TIENDA_ID, NOMBRE, EMAIL, hash]
    );
    console.log('Sysadmin creado:', result.rows[0]);
    console.log(`\nCredenciales:\n  Email: ${EMAIL}\n  Password: ${PASSWORD}`);
    process.exit(0);
  } catch (err) {
    console.error('Error creando sysadmin:', err.message);
    process.exit(1);
  }
}

main();
