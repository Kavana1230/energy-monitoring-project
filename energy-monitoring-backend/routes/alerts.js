const express = require('express');
const router = express.Router();
const { connection } = require('../config/dbSql');
const moment = require('moment');

// POST /api/generate-alerts
router.post('/generate-alerts', async (req, res) => {
  try {
    // Get latest KW, PF, and KWH values per machine from last 1 minute
    const [rows] = await connection.promise().query(`
      SELECT s.met_id, m.machine_name, s.tagname, s.value, s.time
      FROM (
        SELECT * FROM segregation_data
        WHERE time >= NOW() - INTERVAL 1 MINUTE
        ORDER BY time DESC
      ) s
      JOIN meter m ON s.met_id = m.id
      GROUP BY s.met_id, s.tagname
    `);

    const machineMap = new Map();

    rows.forEach(row => {
      const machineId = row.met_id;
      const machineName = row.machine_name;
      const tag = row.tagname;
      const value = parseFloat(row.value);
      const timestamp = moment(row.time).format('YYYY-MM-DD HH:mm:ss');

      if (!machineMap.has(machineId)) {
        machineMap.set(machineId, {
          met_id: machineId,
          machine_name: machineName,
          KW: null,
          KWH: null,
          PF: null,
          timestamp
        });
      }

      const machine = machineMap.get(machineId);
      if (tag.toUpperCase() === 'KW') machine.KW = value;
      if (tag.toUpperCase() === 'KWH') machine.KWH = value;
      if (tag.toUpperCase() === 'PF') machine.PF = value;
    });

    const alerts = [];

    for (const [, machine] of machineMap.entries()) {
      const { met_id, machine_name, KW, PF, KWH, timestamp } = machine;

      let severity = 'Normal';
      let message = '';

      // 🛠️ Fixed template literals here:
      if (KW !== null && KW > 100) {
        severity = 'Critical';
        message = `High KW usage (${KW} KW)`;
      } else if (KW !== null && KW > 50) {
        severity = 'Warning';
        message = `Moderate KW usage (${KW} KW)`;
      }

      if (PF !== null && PF < 0.8) {
        if (severity !== 'Critical') severity = 'Warning';
        message = message
          ? `${message}, Low PF (${PF})`
          : `Low PF (${PF})`;
      }

      if (KW !== null && PF !== null && KWH !== null) {
        const efficiency = (KW * PF * 100) / (KWH || 1);
        if (efficiency < 80) {
          if (severity !== 'Critical') severity = 'Warning';
          message = message
            ? `${message}, Low Efficiency (${efficiency.toFixed(2)}%)`
            : `Low Efficiency (${efficiency.toFixed(2)}%)`;
        }
      }

      alerts.push([
        met_id,
        machine_name,
        'KW/PF/KWH',
        KW || 0,
        timestamp,
        severity,
        message || 'Normal operation'
      ]);
    }

    // ✅ Fixed SQL syntax for bulk insert
    if (alerts.length > 0) {
      await connection.promise().query(
        'INSERT INTO alert (met_id, machine_name, tagname, value, timestamp, severity, message) VALUES ?',
        [alerts]
      );
    }

    res.json({ message: 'Alerts generated successfully', count: alerts.length });
  } catch (err) {
    console.error('Error generating alerts:', err);
    res.status(500).json({ error: 'Failed to generate alerts' });
  }
});

// GET /api/alerts
router.get('/alerts', async (req, res) => {
  try {
    const [rows] = await connection.promise().query(`
      SELECT t1.*
      FROM alert t1
      INNER JOIN (
        SELECT machine_name, MAX(timestamp) AS latest_time
        FROM alert
        GROUP BY machine_name
      ) t2
      ON t1.machine_name = t2.machine_name AND t1.timestamp = t2.latest_time
      ORDER BY t1.machine_name
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching alerts:', err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

module.exports = router;

