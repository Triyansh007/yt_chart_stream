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
