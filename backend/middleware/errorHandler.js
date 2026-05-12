function errorHandler(err, req, res, next) {
  console.error('[Error]', err.message || err);
  const status = err.status || 500;
  res.status(status).json({
    code: 1,
    message: err.message || 'Internal Server Error',
  });
}

module.exports = errorHandler;
