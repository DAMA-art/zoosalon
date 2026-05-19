require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

// Автоматический перевод записей в "в работе"
setInterval(async () => {
  try {
    const db = require('./src/config/database');
    await db.query(
      "UPDATE appointments SET status = 'in_progress' WHERE status = 'confirmed' AND appointment_date <= NOW()"
    );
  } catch (e) {
    // тихо
  }
}, 60000); // проверка каждую минуту

app.listen(PORT, '0.0.0.0', () => {
  console.log('========================================');
  console.log('🚀 Сервер ZooSalon запущен!');
  console.log('📡 API: http://localhost:' + PORT + '/api');
  console.log('💚 Health: http://localhost:' + PORT + '/api/health');
  console.log('========================================');
});