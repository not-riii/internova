require('dotenv').config();

const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const pool = require('../lib/db');

async function main() {
  const role = String(process.env.ACCOUNT_ROLE || '').trim().toLowerCase();
  const name = String(process.env.ACCOUNT_NAME || '').trim();
  const email = String(process.env.ACCOUNT_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ACCOUNT_PASSWORD || '');
  if (!['admin', 'recruiter'].includes(role)) throw new Error('ACCOUNT_ROLE must be admin or recruiter.');
  if (!name || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 190 || password.length < 12 || password.length > 128) {
    throw new Error('Set ACCOUNT_NAME, ACCOUNT_EMAIL, and an ACCOUNT_PASSWORD of 12–128 characters.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) throw new Error('That email already has an account.');
    let recruiterId = null;
    if (role === 'recruiter') {
      recruiterId = randomUUID();
      await connection.execute('INSERT INTO recruiters (id, name, email) VALUES (?, ?, ?)', [recruiterId, name, email]);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute(
      'INSERT INTO users (email, password_hash, role, display_name, recruiter_id) VALUES (?, ?, ?, ?, ?)',
      [email, passwordHash, role, name, recruiterId]
    );
    await connection.commit();
    console.log(`${role} account created for ${email}.`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
