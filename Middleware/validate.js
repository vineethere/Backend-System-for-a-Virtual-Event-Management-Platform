const AppError = require('../utils/AppError');
const { ROLES } = require('../Models/userStore');

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

const validateRegistration = (req, res, next) => {
  const { username, email, password, role = 'attendee' } = req.body || {};
  if (!isNonEmptyString(username)) return next(new AppError(400, 'username is required'));
  if (!EMAIL.test(email || '')) return next(new AppError(400, 'a valid email is required'));
  if (typeof password !== 'string' || password.length < 8) {
    return next(new AppError(400, 'password must be at least 8 characters'));
  }
  if (!ROLES.includes(role)) return next(new AppError(400, `role must be one of: ${ROLES.join(', ')}`));
  return next();
};

const validateLogin = (req, res, next) => {
  const { username, password } = req.body || {};
  if (!isNonEmptyString(username) || !isNonEmptyString(password)) {
    return next(new AppError(400, 'username and password are required'));
  }
  return next();
};

// partial = true for updates: only validate the fields that were sent.
const validateEvent = (partial = false) => (req, res, next) => {
  const { date, time, description } = req.body || {};
  const checks = [
    ['date', date, (v) => DATE.test(v), 'date must be YYYY-MM-DD'],
    ['time', time, (v) => TIME.test(v), 'time must be HH:mm (24-hour)'],
    ['description', description, isNonEmptyString, 'description is required'],
  ];
  if (partial && [date, time, description].every((v) => v === undefined)) {
    return next(new AppError(400, 'provide at least one of: date, time, description'));
  }
  for (const [, value, isValid, message] of checks) {
    if (partial && value === undefined) continue;
    if (!isValid(value)) return next(new AppError(400, message));
  }
  return next();
};

module.exports = { validateRegistration, validateLogin, validateEvent };
