// src/cluster/middleware/auth.js
'use strict';

module.exports = function clusterAuth(req, res, next) {
  const token = process.env.CLUSTER_API_TOKEN || '';
  if (!token) return res.status(500).json({ ok: false, message: 'Cluster auth not configured' });
  const header = req.headers['x-cluster-token'] || req.headers['authorization'];
  if (!header) return res.status(401).json({ ok: false, message: 'Unauthorized' });
  const provided = (Array.isArray(header) ? header[0] : header).toString().replace(/^Bearer\s+/i, '').trim();
  if (provided !== token) return res.status(401).json({ ok: false, message: 'Unauthorized' });
  return next();
};
