/**
 * Express centralized error handling middleware.
 * Normalizes Mongoose validation errors, duplicate key errors, and CastErrors.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Handle duplicate unique keys (e.g., licenseKey, email, username)
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    const friendlyFieldMap = {
      licenseKey: 'A software license with this License Key already exists.',
      email: 'An account with this email address already exists.',
      username: 'This username is already taken.',
    };
    return res.status(409).json({
      success: false,
      message: friendlyFieldMap[field] || `Duplicate value for ${field}.`,
    });
  }

  // Handle Mongoose validation errors
  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  // Handle invalid Mongo ObjectId
  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier provided for ${err.path || 'resource'}.`,
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
}
