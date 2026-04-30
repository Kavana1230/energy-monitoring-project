const express = require("express");
const router = express.Router();
const { connection } = require("../config/dbSql");

router.get("/segregated", (req, res) => {
  const query = `
    SELECT sd.id, sd.met_id, m.machine_name, sd.time, sd.value, sd.tagname
    FROM segregation_data sd
    JOIN meter m ON sd.met_id = m.id
    ORDER BY sd.time DESC
    LIMIT 100
  `;

  connection.query(query, (err, results) => {
    if (err) {
      console.error("❌ Error fetching segregated data:", err.message);
      return res.status(500).json({ error: "Internal Server Error" });
    }

    res.json(results);
  });
});

module.exports = router;