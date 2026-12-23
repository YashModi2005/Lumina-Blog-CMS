const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// The secret signs login tokens. Without one in .env, a random secret is used:
// safe, but everyone has to log in again after each server restart.
if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET is not set in .env: logins will not survive a server restart.');
}
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

function createToken(user) {
  return jwt.sign({ id: user.id }, JWT_SECRET, { algorithm: 'HS256', expiresIn: '1d' });
}

// The user behind "Authorization: Bearer <token>", or null. The role always comes
// from the database, never from anything the browser sends.
async function findUser(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null; // expired or fake token
  }
  return User.findOne({ id: payload.id });
}

function setUser(req, user) {
  req.user = user;
  req.role = user.role;
  req.userId = user.id;
  req.email = user.email;
}

// For public pages that show more to the author or an admin.
async function optionalLogin(req, res, next) {
  const user = await findUser(req);
  if (user) setUser(req, user);
  next();
}

async function requireLogin(req, res, next) {
  const user = await findUser(req);
  if (!user) {
    return res.status(401).json({ message: 'Login required' });
  }
  setUser(req, user);
  next();
}

async function requireAdmin(req, res, next) {
  const user = await findUser(req);
  if (!user) {
    return res.status(401).json({ message: 'Login required' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }
  setUser(req, user);
  next();
}

module.exports = { createToken, optionalLogin, requireLogin, requireAdmin };
