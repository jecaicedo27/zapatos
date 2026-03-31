const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');

module.exports = function(db) {
  const router = express.Router();

  // Login
  router.post('/login', (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
      }

      const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
      if (!user) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const validPassword = bcrypt.compareSync(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, name: user.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        token,
        user: { id: user.id, username: user.username, name: user.name }
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Change password
  router.put('/change-password', (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.user.id);

      if (!bcrypt.compareSync(currentPassword, user.password)) {
        return res.status(400).json({ error: 'Contraseña actual incorrecta' });
      }

      const hashed = bcrypt.hashSync(newPassword, 10);
      db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashed, req.user.id);

      res.json({ message: 'Contraseña actualizada exitosamente' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
