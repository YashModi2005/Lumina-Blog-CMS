// Bad input (wrong type, value not allowed) is the caller's mistake: 400, not 500.
function sendError(res, err) {
  const badInput = err.name === 'ValidationError' || err.name === 'CastError';
  if (!badInput) console.error(err);
  res.status(badInput ? 400 : 500).json({ message: badInput ? err.message : 'Server error' });
}

// For app.param / router.param: ids are plain numbers.
function numericId(req, res, next, value) {
  if (!/^\d{1,15}$/.test(value)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  next();
}

module.exports = { sendError, numericId };
