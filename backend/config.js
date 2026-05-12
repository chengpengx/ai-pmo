module.exports = {
  port: process.env.PORT || 3001,
  dbPath: process.env.DB_PATH || __dirname + '/data/pmo.db',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
