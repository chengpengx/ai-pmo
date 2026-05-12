const jwt = require('jsonwebtoken');

const JWT_SECRET = 'ai-pmo-secret-key-2026';

/**
 * JWT 认证中间件
 * 从 Authorization: Bearer <token> 提取并验证 JWT
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: '未提供认证令牌', data: null });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ code: 401, message: '令牌无效或已过期', data: null });
  }
}

/**
 * 角色权限检查工厂函数
 * @param {string[]} allowedRoles - 允许访问的角色列表
 * @returns {Function} Express 中间件
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ code: 401, message: '未认证', data: null });
    }
    const role = req.user.role || 'viewer';
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ code: 403, message: '权限不足，需要 ' + allowedRoles.join('/') + ' 角色', data: null });
    }
    next();
  };
}

/**
 * 写操作权限检查（admin + editor）
 */
function requireWrite() {
  return requireRole('admin', 'editor');
}

/**
 * 管理员权限检查（仅 admin）
 */
function requireAdmin() {
  return requireRole('admin');
}

module.exports = authMiddleware;
module.exports.JWT_SECRET = JWT_SECRET;
module.exports.requireRole = requireRole;
module.exports.requireWrite = requireWrite;
module.exports.requireAdmin = requireAdmin;
