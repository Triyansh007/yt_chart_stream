// src/runtime/commandListener.js
// ESM module: CommandListener subscribes to Redis pub/sub channel for this node

import EventEmitter from "events";
import RedisStore from "../storage/RedisStore.js";

/**
 * CommandListener
 * - Subscribes to Redis channel `stream:commands:{nodeId}`
 * - Emits 'command' event with parsed JSON payload
 * - Handles reconnection and basic error handling
 */
export default class CommandListener extends EventEmitter {
  /**
   * @param {object} deps
   * @param {string} deps.nodeId
   * @param {import('../storage/RedisStore').default.client} deps.redisClient (optional)
   * @param {object} deps.logger
   */
  constructor({ nodeId, redisClient = null, logger = console } = {}) {
    super();
    if (!nodeId) throw new Error("nodeId required for CommandListener");
    this.nodeId = nodeId;
    this.redis = redisClient || RedisStore.client;
    this.logger = logger;
    this.channel = `stream:commands:${this.nodeId}`;
    this._subscribed = false;
    this._onMessage = this._onMessage.bind(this);
  }

  async start() {
    if (!this.redis) throw new Error("redis client required");
    try {
      // subscribe with callback
      await this.redis.subscribe(this.channel, this._onMessage);
      this._subscribed = true;
      this.logger.info({ channel: this.channel }, "CommandListener subscribed");
    } catch (e) {
      this.logger.error({ err: e }, "CommandListener failed to subscribe");
      throw e;
    }
  }

  async stop() {
    if (!this._subscribed) return;
    try {
      await this.redis.unsubscribe(this.channel, this._onMessage);
      this._subscribed = false;
      this.logger.info(
        { channel: this.channel },
        "CommandListener unsubscribed",
      );
    } catch (e) {
      this.logger.warn({ err: e }, "CommandListener unsubscribe failed");
    }
  }

  _onMessage(message, channel) {
    try {
      this.logger.debug({ channel, message }, "command received");
      const cmd = JSON.parse(message);
      this.emit("command", cmd);
    } catch (e) {
      this.logger.error({ err: e, message }, "failed to parse command message");
    }
  }
}
