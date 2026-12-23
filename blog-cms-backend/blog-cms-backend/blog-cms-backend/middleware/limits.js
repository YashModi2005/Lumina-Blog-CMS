const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// Render puts Cloudflare in front of the app, and Cloudflare sets this header to the real visitor.
// Anywhere else a visitor could fake the header, so it is only used on Render.
function visitorIp(req) {
  const ip = (process.env.RENDER && req.headers['cf-connecting-ip']) || req.ip;
  return ipKeyGenerator(ip);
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
