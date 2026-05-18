const db = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const authController = {
  // Вход
  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      console.log('📧 Попытка входа:', email);

      const result = await db.query(
        'SELECT u.*, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        console.log('❌ Пользователь не найден:', email);
        return res.status(401).json({ error: 'Неверный email или пароль' });
      }

      const user = result.rows[0];

      if (user.is_blocked) {
        return res.status(403).json({ error: 'Аккаунт заблокирован' });
      }

      let passwordValid = false;
      
      // Простая проверка для тестовых паролей
      if (password === user.password_hash) {
        passwordValid = true;
      } else {
        try {
          passwordValid = await bcrypt.compare(password, user.password_hash);
        } catch (e) {
          passwordValid = false;
        }
      }

      if (!passwordValid) {
        console.log('❌ Неверный пароль:', email);
        return res.status(401).json({ error: 'Неверный email или пароль' });
      }

      const token = jwt.sign(
        { 
          id: user.id, 
          email: user.email, 
          role: user.role_name,
          full_name: user.full_name 
        },
        process.env.JWT_SECRET || 'zoosalon_secret',
        { expiresIn: '24h' }
      );

      console.log('✅ Вход успешен:', email);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone_number,
          full_name: user.full_name,
          role: user.role_name,
        },
      });
    } catch (err) {
      console.error('💥 Ошибка входа:', err.message);
      res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
  },

  // Регистрация клиента
  register: async (req, res) => {
    try {
      const { email, password, phone, full_name } = req.body;

      if (!email || !password || !phone) {
        return res.status(400).json({ error: 'Email, пароль и телефон обязательны' });
      }

      const existing = await db.query(
        'SELECT id FROM users WHERE email = $1 OR phone_number = $2', 
        [email, phone]
      );
      
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Пользователь с таким email или телефоном уже существует' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const roleResult = await db.query("SELECT id FROM roles WHERE name = 'Client'");
      const clientRoleId = roleResult.rows[0]?.id || 1;

      const result = await db.query(
        'INSERT INTO users (email, password_hash, phone_number, full_name, role_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, phone_number, full_name, created_at',
        [email, hashedPassword, phone, full_name || '', clientRoleId]
      );

      console.log('✅ Зарегистрирован:', email);

      res.status(201).json({
        message: 'Регистрация успешна',
        user: result.rows[0],
      });
    } catch (err) {
      console.error('💥 Ошибка регистрации:', err.message);
      res.status(500).json({ error: 'Ошибка при регистрации' });
    }
  },

  // Получить профиль
  getProfile: async (req, res) => {
    try {
      const result = await db.query(
        'SELECT id, email, phone_number, full_name, role_id, created_at FROM users WHERE id = $1',
        [req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка профиля:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = authController;