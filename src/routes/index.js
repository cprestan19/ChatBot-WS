// Definición de rutas — webhook público + API protegida con JWT
const { Router } = require('express');
const autenticar = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { handleWebhook } = require('../controllers/webhook.controller');
const {
  login,
  stats,
  conversaciones,
  mensajes,
  enviarCuenta,
  confirmarPagoCtrl,
  enviarMensaje,
} = require('../controllers/panel.controller');
const {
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
} = require('../controllers/config.controller');

const router = Router();

router.post('/webhook', handleWebhook);

router.post('/api/auth/login', login);

router.get('/api/panel/stats', autenticar, stats);
router.get('/api/panel/conversaciones', autenticar, conversaciones);
router.get('/api/panel/conversaciones/:id/mensajes', autenticar, mensajes);
router.post('/api/panel/conversaciones/:id/enviar-cuenta', autenticar, enviarCuenta);
router.post('/api/panel/conversaciones/:id/confirmar-pago', autenticar, confirmarPagoCtrl);
router.post('/api/panel/conversaciones/:id/mensaje', autenticar, enviarMensaje);

// Configuración (solo sysadmin)
router.get('/api/config/vendedores', autenticar, requireRole('sysadmin'), listarVendedores);
router.post('/api/config/vendedores', autenticar, requireRole('sysadmin'), crearVendedor);
router.put('/api/config/vendedores/:id', autenticar, requireRole('sysadmin'), editarVendedor);
router.patch('/api/config/vendedores/:id/toggle', autenticar, requireRole('sysadmin'), toggleVendedor);
router.get('/api/config/tiendas', autenticar, requireRole('sysadmin'), listarTiendas);
router.post('/api/config/tiendas', autenticar, requireRole('sysadmin'), crearTienda);
router.put('/api/config/tiendas/:id', autenticar, requireRole('sysadmin'), editarTienda);
router.get('/api/config/cuentas', autenticar, requireRole('sysadmin'), listarCuentas);
router.post('/api/config/cuentas', autenticar, requireRole('sysadmin'), crearCuenta);
router.put('/api/config/cuentas/:id', autenticar, requireRole('sysadmin'), editarCuenta);
router.patch('/api/config/cuentas/:id/toggle', autenticar, requireRole('sysadmin'), toggleCuenta);
router.delete('/api/config/cuentas/:id', autenticar, requireRole('sysadmin'), eliminarCuenta);
router.get('/api/config/logs', autenticar, requireRole('sysadmin'), listarLogs);

module.exports = router;
