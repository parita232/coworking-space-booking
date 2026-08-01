const ApiError = require('../utils/ApiError');

/**
 * Role-based authorization middleware.
 * Usage: authorize('admin') or authorize('member', 'admin')
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'Insufficient permissions'));
  }

  next();
};

module.exports = authorize;
