// src/cluster/routes/clusterRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ClusterIndex = require('../index');

// Protect all cluster routes
router.use(auth);

router.get('/leader/status', (req, res) => {
  try {
    const leader = ClusterIndex.leaderElector && ClusterIndex.leaderElector.isLeader();
    return res.json({ ok: true, isLeader: !!leader, instanceId: ClusterIndex.instanceId });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.get('/metrics', async (req, res) => {
  try {
    const cm = ClusterIndex.clusterManager;
    if (!cm) return res.status(500).json({ ok: false, message: 'clusterManager not initialized' });
    const metrics = await cm.metrics();
    return res.json({ ok: true, metrics });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.get('/nodes', async (req, res) => {
  try {
    const nr = ClusterIndex.nodeRegistry || null;
    if (!nr) return res.status(500).json({ ok: false, message: 'nodeRegistry not initialized' });
    const nodes = await nr.getAllNodes();
    return res.json({ ok: true, nodes });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.post('/node/create', async (req, res) => {
  try {
    const { market, symbol } = req.body;
    if (!market || !symbol) return res.status(400).json({ ok: false, message: 'market and symbol required' });
    const cm = ClusterIndex.clusterManager;
    if (!cm) return res.status(500).json({ ok: false, message: 'clusterManager not initialized' });
    if (!ClusterIndex.leaderElector.isLeader()) return res.status(403).json({ ok: false, message: 'only leader can create nodes' });
    const result = await cm.createNodeDistributed(market, symbol);
    return res.json({ ok: true, result });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.post('/node/destroy', async (req, res) => {
  try {
    const { nodeId } = req.body;
    if (!nodeId) return res.status(400).json({ ok: false, message: 'nodeId required' });
    const cm = ClusterIndex.clusterManager;
    if (!cm) return res.status(500).json({ ok: false, message: 'clusterManager not initialized' });
    if (!ClusterIndex.leaderElector.isLeader()) return res.status(403).json({ ok: false, message: 'only leader can destroy nodes' });
    const result = await cm.destroyNodeDistributed(nodeId);
    return res.json({ ok: true, result });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.post('/reconcile', async (req, res) => {
  try {
    if (!ClusterIndex.leaderElector.isLeader()) return res.status(403).json({ ok: false, message: 'only leader can reconcile' });
    await ClusterIndex.clusterManager.reconcile();
    return res.json({ ok: true, message: 'reconcile started' });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

router.post('/rebalance', async (req, res) => {
  try {
    if (!ClusterIndex.leaderElector.isLeader()) return res.status(403).json({ ok: false, message: 'only leader can rebalance' });
    // For now, rebalance is same as reconcile (placeholder)
    await ClusterIndex.clusterManager.reconcile();
    return res.json({ ok: true, message: 'rebalance started' });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

module.exports = router;
