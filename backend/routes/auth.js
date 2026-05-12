const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = 'ai-pmo-secret-key-2026';
const SALT_ROUNDS = 8;

/**
 * 确保默认管理员用户存在
 */
function ensureDefaultAdmin() {
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existing) {
    const hash = bcrypt.hashSync('Admin@2026', SALT_ROUNDS);
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', hash, 'admin');
    console.log('✅ 默认管理员用户已创建: admin');
  }
}

// 模块加载时自动创建默认管理员
ensureDefaultAdmin();

/**
 * POST /api/auth/login
 * 登录，返回 JWT token
 */
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码不能为空', data: null });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) {
    return res.status(401).json({ code: 401, message: '用户名或密码错误', data: null });
  }

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    return res.status(401).json({ code: 401, message: '用户名或密码错误', data: null });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    code: 0,
    message: '登录成功',
    data: {
      token,
      user: { id: user.id, username: user.username, role: user.role },
    },
  });
});

/**
 * POST /api/auth/register
 * 注册新用户
 */
router.post('/register', (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码不能为空', data: null });
  }

  // 只有 admin 可以创建 admin 角色的用户
  if (role === 'admin') {
    return res.status(403).json({ code: 403, message: '不能直接注册管理员账户', data: null });
  }
  const validRoles = ['admin', 'editor', 'viewer'];
  const userRole = validRoles.includes(role) ? role : 'viewer';

  if (password.length < 4) {
    return res.status(400).json({ code: 400, message: '密码长度不能少于4位', data: null });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(409).json({ code: 409, message: '用户名已存在', data: null });
  }

  const hash = bcrypt.hashSync(password, SALT_ROUNDS);
  const result = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hash, userRole);

  res.status(201).json({
    code: 0,
    message: '注册成功',
    data: {
      user: { id: result.lastInsertRowid, username, role: userRole },
    },
  });
});

/**
 * GET /api/auth/profile
 * 获取当前用户信息（需要认证）
 */
router.get('/profile', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, username, role, createdAt FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ code: 404, message: '用户不存在', data: null });
  }

  res.json({ code: 0, message: 'ok', data: user });
});

module.exports = router;
