const Database = require("better-sqlite3");
const db = new Database("/Users/xichengpeng/.qclaw/workspace/ai-pmo/backend/data/pmo.db");
const bcrypt = require("bcryptjs");

// Step 1: Read existing data
const users = db.prepare("SELECT * FROM users").all();
console.log("Current users:", users.map(u => u.username + ":" + u.role));

// Step 2: Create new table
db.exec(`
CREATE TABLE IF NOT EXISTS users_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin','editor','viewer')),
  createdAt TEXT DEFAULT (datetime('now','localtime'))
)
`);

// Step 3: Copy data with role mapping
const insert = db.prepare("INSERT INTO users_new (id, username, password, role, createdAt) VALUES (?,?,?,?,?)");
for (const u of users) {
  let role = u.role;
  if (role === 'manager') role = 'editor';
  insert.run(u.id, u.username, u.password, role, u.createdAt);
}

// Step 4: Swap tables
db.exec("DROP TABLE users");
db.exec("ALTER TABLE users_new RENAME TO users");

// Step 5: Add editor user
try {
  const hash = bcrypt.hashSync('Editor@2026', 10);
  db.prepare("INSERT INTO users (username, password, role) VALUES (?,?,?)").run('editor', hash, 'editor');
  console.log('Created editor user');
} catch(e) {
  console.log('Editor user:', e.message);
}

const all = db.prepare("SELECT id, username, role FROM users").all();
console.log("All users:", JSON.stringify(all));
