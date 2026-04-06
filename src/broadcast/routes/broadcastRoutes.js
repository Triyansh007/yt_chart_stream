// src/broadcast/routes/broadcastRoutes.js
"use strict";

const express = require("express");
const router = express.Router();

const { broadcastManager } = require("../index"); // singleton created in index.js

// Helper: validate market name and symbol
function normalizeMarket(m) {
  if (!m) return null;
  return m.toString().toLowerCase();
}
function normalizeSymbol(s) {
  if (!s) return null;
  return s.toString().toUpperCase();
}

/**
 * POST /api/broadcast/enableMarket
 * body: { market: 'crypto' }
 */
router.post("/enableMarket", async (req, res) => {
  try {
    const market = normalizeMarket(req.body.market);
    if (!market) return res.status(400).json({ error: "market required" });

    await broadcastManager.enableMarket(market);
    // Optionally trigger reconciliation
    await broadcastManager.reconcile();
    return res.json({ ok: true, state: broadcastManager.getState() });
  } catch (err) {
    broadcastManager.logger.error({ err }, "enableMarket failed");
    return res.status(500).json({ error: err.message || "internal error" });
  }
});

/**
 * POST /api/broadcast/disableMarket
 * body: { market: 'mcx' }
 */
router.post("/disableMarket", async (req, res) => {
  try {
    const market = normalizeMarket(req.body.market);
    if (!market) return res.status(400).json({ error: "market required" });

    await broadcastManager.disableMarket(market);
    await broadcastManager.reconcile();
    return res.json({ ok: true, state: broadcastManager.getState() });
  } catch (err) {
    broadcastManager.logger.error({ err }, "disableMarket failed");
    return res.status(500).json({ error: err.message || "internal error" });
  }
});

/**
 * POST /api/broadcast/addSymbol
 * body: { market: 'crypto', symbol: 'BTC' }
 */
router.post("/addSymbol", async (req, res) => {
  try {
    const market = normalizeMarket(req.body.market);
    const symbol = normalizeSymbol(req.body.symbol);
    if (!market || !symbol)
      return res.status(400).json({ error: "market and symbol required" });

    const symbols = await broadcastManager.addSymbol(market, symbol);
    // If market is enabled, scheduler will start node automatically
    await broadcastManager.reconcile();
    return res.json({
      ok: true,
      market,
      symbols: broadcastManager.listSymbols(market),
      state: broadcastManager.getState(),
    });
  } catch (err) {
    broadcastManager.logger.error({ err }, "addSymbol failed");
    return res.status(500).json({ error: err.message || "internal error" });
  }
});

/**
 * POST /api/broadcast/removeSymbol
 * body: { market: 'crypto', symbol: 'BTC' }
 */
router.post("/removeSymbol", async (req, res) => {
  try {
    const market = normalizeMarket(req.body.market);
    const symbol = normalizeSymbol(req.body.symbol);
    if (!market || !symbol)
      return res.status(400).json({ error: "market and symbol required" });

    const symbols = await broadcastManager.removeSymbol(market, symbol);
    await broadcastManager.reconcile();
    return res.json({
      ok: true,
      market,
      symbols: broadcastManager.listSymbols(market),
      state: broadcastManager.getState(),
    });
  } catch (err) {
    broadcastManager.logger.error({ err }, "removeSymbol failed");
    return res.status(500).json({ error: err.message || "internal error" });
  }
});

/**
 * GET /api/broadcast/state
 */
router.get("/state", async (req, res) => {
  try {
    const state = broadcastManager.getState();
    const activeNodes = broadcastManager.scheduler.getActiveNodes();
    return res.json({
      ok: true,
      state,
      activeNodes,
      nodeCount: activeNodes.length,
    });
  } catch (err) {
    broadcastManager.logger.error({ err }, "get state failed");
    return res.status(500).json({ error: err.message || "internal error" });
  }
});

module.exports = router;
