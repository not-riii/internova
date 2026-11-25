const mysql = require('mysql2/promise');

const ssl = process.env.NODE_ENV === 'production'
  ? {
      rejectUnauthorized: true,
      ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') } : {})
    }
  : process.env.DB_SSL_CA
    ? { rejectUnauthorized: true, ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') }
    : undefined;

module.exports = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'internship_hub',
  ssl,
  timezone: 'Z',
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0
});
