exports.validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    const error = new Error("All fields are required");
    error.statusCode = 400;
    return next(error);
  }

  if ([name, email, password].some(value => typeof value !== 'string')) {
    const error = new Error("Name, email and password must be text");
    error.statusCode = 400;
    return next(error);
  }

  if (password.length < 6) {
    const error = new Error("Password must be at least 6 characters");
    error.statusCode = 400;
    return next(error);
  }

  next();
};

exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    return next(error);
  }

  next();
};
