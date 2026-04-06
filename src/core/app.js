//src/core/app.js
const express = require("express");
const cors = require("cors");
const routes = require("../api/routes");
const logger = require("../utils/logger");

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "4mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (req, res) => {
    res.json({
      ok: true,
      service: "yt-chart-system",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/v1", routes);

  // Broadcast control routes (mobile operator API)
  // Mounted at /api/broadcast
  try {
    const broadcastRoutes = require("../broadcast/routes/broadcastRoutes");
    app.use("/api/broadcast", broadcastRoutes);
  } catch (err) {
    // If broadcast subsystem is not present yet, log a warning but keep app running
    logger.warn({ err }, "Broadcast routes not mounted (missing subsystem)");
  }

  // Cluster control routes (protected)
  try {
    const clusterRoutes = require("../cluster/routes/clusterRoutes");
    app.use("/api/cluster", clusterRoutes);
  } catch (err) {
    logger.warn({ err }, "Cluster routes not mounted (missing subsystem)");
  }

  app.use((req, res) => {
    res.status(404).json({
      ok: false,
      message: "Route not found",
    });
  });

  app.use((err, req, res, next) => {
    logger.error({ err }, "Unhandled error");
    res.status(err.status || 500).json({
      ok: false,
      message: err.message || "Internal Server Error",
    });
  });

  return app;
}

module.exports = { createApp };
