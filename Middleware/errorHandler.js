const AppError = require('../utils/AppError');

const notFound = (req, res, next) => next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// Every error in the app ends up here, so the API returns one error shape.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { status: 400, message: 'Malformed JSON body' } });
  }
  const status = err instanceof AppError ? err.statusCode : 500;
  if (status === 500) console.error(err);
  const message = status === 500 ? 'Internal server error' : err.message;
  return res.status(status).json({ error: { status, message } });
};

module.exports = { notFound, errorHandler };
