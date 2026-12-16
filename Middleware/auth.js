const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Who are you? Verifies "Authorization: Bearer <token>" and sets req.user.
const authenticate = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Missing or malformed Authorization header'));
  }
  try {
    const { username, email, role } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { username, email, role };
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired token'));
  }
};

// What may you do? Runs after authenticate.
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError(403, `Requires role: ${roles.join(' or ')}`));
  }
  return next();
};

module.exports = { authenticate, requireRole };
