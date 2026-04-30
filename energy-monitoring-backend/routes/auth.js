// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const { connection } = require('../config/dbSql'); // your MySQL setup

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';
  connection.query(query, [username, password], (err, results) => {
    if (err) return res.status(500).json({ success: false, error: 'DB error' });

    if (results.length > 0) {
      res.json({ success: true, username: results[0].username });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });
});

module.exports = router;
