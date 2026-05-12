const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('./config');

// Ensure data directory exists
const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(config.dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Auto-create tables on startup
function initSchema() {
  const schemaPath = path.join(__dirname, 'models', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  // Split by statement and skip ALTER TABLE errors (duplicate columns on restart)
  const statements = schema.split(';').map(s => s.trim()).filter(Boolean);
  for (const stmt of statements) {
    try {
      db.exec(stmt);
    } catch (err) {
      if (err.message.includes('duplicate column') || err.message.includes('already exists')) continue;
      throw err;
    }
  }
}

initSchema();

module.exports = db;
