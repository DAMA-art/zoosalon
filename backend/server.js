require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log('========================================');
  console.log('🚀 Сервер ZooSalon запущен!');
  console.log('📡 API: http://localhost:' + PORT + '/api');
  console.log('💚 Health: http://localhost:' + PORT + '/api/health');
  console.log('========================================');
});