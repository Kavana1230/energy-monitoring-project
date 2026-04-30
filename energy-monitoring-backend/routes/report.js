const express = require('express');
const router = express.Router();
const { connection } = require('../config/dbSql');

// GET /api/report?from=YYYY-MM-DD&to=YYYY-MM-DD&machine=1&tag=KW
router.get('/report', async (req, res) => {
  const { from, to, machine, tag } = req.query;

  let query = `
    SELECT 
      DATE(s.time) AS Date,
      TIME(s.time) AS Time,
      s.tagname AS TagName,
      s.value AS Value,
      m.machine_name
    FROM segregation_data s
    JOIN meter m ON s.met_id = m.id
    WHERE 1 = 1
  `;

  let params = [];

  if (from && to) {
    query += ` AND DATE(s.time) BETWEEN ? AND ?`;
    params.push(from, to);
  }

  if (machine) {
    query += ` AND s.met_id = ?`;
    params.push(machine);
  }

  if (tag) {
    query += ` AND s.tagname = ?`;
    params.push(tag);
  }

  query += ` ORDER BY s.time DESC`;

  try {
    const [rows] = await connection.promise().query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching report data:', err);
    res.status(500).json({ error: 'Failed to fetch report data' });
  }
});

module.exports = router;
