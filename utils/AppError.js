// An error that knows which HTTP status it maps to.
// Throw it anywhere; the central error handler turns it into a response.
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
