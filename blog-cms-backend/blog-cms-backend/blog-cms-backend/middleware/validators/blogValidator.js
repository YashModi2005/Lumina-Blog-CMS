exports.validateCreateBlog = (req, res, next) => {
  const { title, content } = req.body;

  if (!title || !content) {
    const error = new Error("Title and content are required");
    error.statusCode = 400;
    return next(error);
  }

  if (title.length < 5) {
    const error = new Error("Title must be at least 5 characters");
    error.statusCode = 400;
    return next(error);
  }

  next();
};

exports.validateUpdateBlog = (req, res, next) => {
  const { title, content } = req.body;

  if (!title && !content) {
    const error = new Error("At least one field is required to update");
    error.statusCode = 400;
    return next(error);
  }

  next();
};
