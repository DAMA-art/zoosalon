const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Токен не предоставлен' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'zoosalon_secret');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истекший токен' });
  }
};

// Проверка роли администратора
const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role === 'Administrator') {
    next();
  } else {
    return res.status(403).json({ error: 'Доступ запрещён. Требуются права администратора.' });
  }
};

module.exports = { authMiddleware, adminMiddleware };