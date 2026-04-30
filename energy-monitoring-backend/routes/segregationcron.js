const router = require("express").Router();
const { Segregation } = require("../controllers/CRON/SegregationCron");

module.exports = (app) => {
  Segregation(); // Start cron
  app.use("/api", router); // Optional: API route mount
};