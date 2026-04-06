// src/channel/channelController.js
// Controller for Channel HTTP API

/**
 * Expects a ChannelManager instance injected via closure
 */

export function createChannelController({ channelManager, logger = console } = {}) {
  if (!channelManager) throw new Error('channelManager required');

  async function listChannels(req, res) {
    try {
      const channels = await channelManager.listChannels();
      res.json({ ok: true, channels });
    } catch (e) {
      logger.error({ err: e }, 'listChannels failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  async function createChannel(req, res) {
    try {
      const body = req.body;
      // basic validation
      if (!body || !body.channelId) return res.status(400).json({ ok: false, message: 'channelId required' });
      const created = await channelManager.registerChannel(body);
      res.status(201).json({ ok: true, channel: created });
    } catch (e) {
      logger.error({ err: e }, 'createChannel failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  async function updateChannel(req, res) {
    try {
      const id = req.params.id;
      const patch = req.body;
      const updated = await channelManager.updateChannel(id, patch);
      res.json({ ok: true, channel: updated });
    } catch (e) {
      logger.error({ err: e }, 'updateChannel failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  async function deleteChannel(req, res) {
    try {
      const id = req.params.id;
      await channelManager.deleteChannel(id);
      res.json({ ok: true });
    } catch (e) {
      logger.error({ err: e }, 'deleteChannel failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  async function startChannel(req, res) {
    try {
      const id = req.params.id;
      const channel = await channelManager.startChannel(id);
      res.json({ ok: true, channel });
    } catch (e) {
      logger.error({ err: e }, 'startChannel failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  async function stopChannel(req, res) {
    try {
      const id = req.params.id;
      await channelManager.stopChannel(id);
      res.json({ ok: true });
    } catch (e) {
      logger.error({ err: e }, 'stopChannel failed');
      res.status(500).json({ ok: false, error: e.message });
    }
  }

  return {
    listChannels,
    createChannel,
    updateChannel,
    deleteChannel,
    startChannel,
    stopChannel,
  };
}

export default createChannelController;
// src/channel/channelRoutes.js
// Express router for channel management API

import express from 'express';
import createChannelController from './channelController.js';

export default function createChannelRouter({ channelManager, logger = console } = {}) {
  if (!channelManager) throw new Error('channelManager required to create router');
  const controller = createChannelController({ channelManager, logger });
  const router = express.Router();

  router.get('/', controller.listChannels);
  router.post('/', controller.createChannel);
  router.put('/:id', controller.updateChannel);
  router.delete('/:id', controller.deleteChannel);

  router.post('/:id/start', controller.startChannel);
  router.post('/:id/stop', controller.stopChannel);

  return router;
}
