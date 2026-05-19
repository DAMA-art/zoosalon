const express = require('express');
const cors = require('cors');

// Маршруты
const authRoutes = require('./routes/auth.routes');
const mastersRoutes = require('./routes/masters.routes');
const servicesRoutes = require('./routes/services.routes');
const petsRoutes = require('./routes/pets.routes');
const appointmentsRoutes = require('./routes/appointments.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const reportsRoutes = require('./routes/reports.routes');
const clientsRoutes = require('./routes/clients.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логирование
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`📥 ${timestamp} | ${req.method} ${req.url}`);
  
  if (req.body && Object.keys(req.body).length > 0) {
    const bodyCopy = { ...req.body };
    if (bodyCopy.password) bodyCopy.password = '***';
    console.log('   Body:', JSON.stringify(bodyCopy).substring(0, 200));
  }
  
  next();
});

// Маршруты API
app.use('/api/auth', authRoutes);
app.use('/api/masters', mastersRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/clients', clientsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'ZooSalon API работает',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error('💥 Ошибка:', err.message);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

module.exports = app;