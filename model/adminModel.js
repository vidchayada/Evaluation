const db = require('../config/db');
const bcrypt = require('bcrypt');

const AdminModel = {
  async findByUsername(username) {
    const [rows] = await db.query(
      'SELECT * FROM admins WHERE username = ?', [username]
    );
    return rows[0] || null;
  },

  async verifyPassword(plain, hashed) {
    return bcrypt.compare(plain, hashed);
  },
};

module.exports = AdminModel;