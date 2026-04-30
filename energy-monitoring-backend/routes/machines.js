const express = require('express');
const router = express.Router();
const { connection } = require('../config/dbSql');

// GET all machine names
router.get('/machines', (req, res) => {
  const sql = 'SELECT id, asset_id, machine_name FROM meter';
  connection.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching machine names:', err);
      return res.status(500).json({ error: 'Database query failed' });
    }
    res.json(results);
  });
});

module.exports = router;
