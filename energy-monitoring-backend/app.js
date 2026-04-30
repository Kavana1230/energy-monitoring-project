const express = require("express");
const app = express();
const dotenv = require("dotenv");
const cors = require("cors");

// Load environment variables
dotenv.config(); //

// Middleware
app.use(cors());
app.use(express.json());

// Database connection (Ensure you have this file: backend/config/)
const { connection } = require("./config/dbSql");
// CRON related imports (Ensure these files exist in backend/controllers/CRON/)
const { AutoGenerateAlerts } = require("./controllers/CRON/AlertGeneratorCron");

// Route Imports (Ensure these files exist in backend/routes/)
const segregationRoute = require("./routes/segregationcron");
const viewSegregatedData = require("./routes/viewSegregatedData");
const reportRoute = require("./routes/report");
const machineRoutes = require("./routes/machines");
const alertsRoutes = require("./routes/alerts");
const authRoutes = require('./routes/auth');

// CRON Jobs
const { Segregation } = require("./controllers/CRON/SegregationCron");
const { SimulateInsert } = require("./controllers/CRON/SimulateInsert");

// Start background jobs
Segregation();
SimulateInsert();
AutoGenerateAlerts();

// API Routes
app.use("/api", reportRoute);
app.use("/api", machineRoutes);
app.use("/api", alertsRoutes);
app.use('/api/auth', authRoutes);
segregationRoute(app); //
app.use("/api", viewSegregatedData); //

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});