const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'pet_salon',
  user: process.env.DB_USER || 'dasha',
  password: process.env.DB_PASSWORD || '1111',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Ошибка подключения к PostgreSQL:', err.message);
    return;
  }
  console.log('✅ Успешное подключение к PostgreSQL (база: ' + (process.env.DB_NAME || 'pet_salon') + ')');
  release();
});

module.exports = pool;