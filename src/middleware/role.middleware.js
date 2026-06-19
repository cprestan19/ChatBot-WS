function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.vendedor || !roles.includes(req.vendedor.rol)) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    next();
  };
}

module.exports = requireRole;
