const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// The hosting service puts the visitor's real address in a header. Anywhere else a visitor
// could fake these headers, so each one is only used on its own service.
function visitorIp(req) {
  const ip =
    (process.env.VERCEL && req.headers['x-real-ip']) ||
    (process.env.RENDER && req.headers['cf-connecting-ip']) ||
    req.ip;
  return ip ? ipKeyGenerator(ip) : 'unknown';
}

function limit({ minutes, max, message, ...options }) {
  return rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: { xForwardedForHeader: false }, // visitorIp() above takes care of proxies
    keyGenerator: visitorIp,
    message: { message },
    ...options
  });
}

module.exports = {
  // Only wrong passwords count, so normal users never notice this.
  loginLimit: limit({ minutes: 15, max: 20, skipSuccessfulRequests: true, message: 'Too many wrong passwords. Please try again in 15 minutes.' }),
  registerLimit: limit({ minutes: 60, max: 10, message: 'Too many new accounts from this network. Please try again later.' }),
  writeLimit: limit({ minutes: 10, max: 30, message: 'You are posting too fast. Please wait a few minutes.' })
};
