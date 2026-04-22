function requireLogin(req, res, next) {
  const role = req.headers['x-role'];
  const userId = req.headers['x-userid'];
  const email = req.headers['x-email'];

  if (!role) {
    return res.status(401).json({ message: 'Login required' });
  }

  req.role = role;
  req.userId = userId ? Number(userId) : null;
  req.email = email;
  next();
}

function requireAdmin(req, res, next) {
  const role = req.headers['x-role'];

  if (!role) {
    return res.status(401).json({ message: 'Login required' });
  }

  if (role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }

  req.role = role;
  next();
}

module.exports = { requireLogin, requireAdmin };
