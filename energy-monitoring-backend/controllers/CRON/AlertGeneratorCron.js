const axios = require('axios');
const cron = require('node-cron');

exports.AutoGenerateAlerts = () => {
  // Runs every 20 seconds
  cron.schedule("*/20 * * * * *", async () => {
    try {
      console.log("🚨 Generating alerts...");
      await axios.post("http://localhost:5000/api/generate-alerts");
    } catch (err) {
      console.error("❌ Alert generation failed:", err.message);
    }
  });

  console.log("📅 Alert generator CRON scheduled.");
};
