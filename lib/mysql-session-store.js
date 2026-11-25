const session = require('express-session');

class MySQLSessionStore extends session.Store {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  get(sessionId, callback) {
    this.pool.execute(
      'SELECT session_data FROM user_sessions WHERE session_id = ? AND expires_at > UTC_TIMESTAMP(3)',
      [sessionId]
    ).then(([rows]) => {
      if (!rows.length) return callback(null, null);
      callback(null, JSON.parse(rows[0].session_data));
    }).catch(callback);
  }

  set(sessionId, sessionData, callback = () => {}) {
    const expiresAt = sessionData.cookie && sessionData.cookie.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + (sessionData.cookie?.originalMaxAge || 86400000));
    this.pool.execute(`
      INSERT INTO user_sessions (session_id, session_data, expires_at)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE session_data = VALUES(session_data), expires_at = VALUES(expires_at)
    `, [sessionId, JSON.stringify(sessionData), expiresAt]).then(() => callback(null)).catch(callback);
  }

  touch(sessionId, sessionData, callback = () => {}) {
    const expiresAt = sessionData.cookie && sessionData.cookie.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + (sessionData.cookie?.originalMaxAge || 86400000));
    this.pool.execute(
      'UPDATE user_sessions SET expires_at = ? WHERE session_id = ?',
      [expiresAt, sessionId]
    ).then(() => callback(null)).catch(callback);
  }

  destroy(sessionId, callback = () => {}) {
    this.pool.execute('DELETE FROM user_sessions WHERE session_id = ?', [sessionId])
      .then(() => callback(null)).catch(callback);
  }

  clear(callback = () => {}) {
    this.pool.execute('DELETE FROM user_sessions')
      .then(() => callback(null)).catch(callback);
  }
}

module.exports = MySQLSessionStore;
