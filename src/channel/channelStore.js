// src/channel/channelStore.js
// ESM module: Redis-backed ChannelStore

import RedisStore from '../storage/RedisStore.js';

/**
 * Redis schema:
 * - channels:config -> set of channel IDs
 * - channels:active -> set of active channel IDs
 * - channels:{id} -> hash containing channel config JSON fields
 *
 * Channel object example:
 * { channelId: "btc-channel", market: "crypto", symbols: ["BTCUSDT"], overlays: true, commentary: true, streamNode: "node-1", youtubeStreamKey: "xxxx" }
 */

export default class ChannelStore {
  constructor({ redis = RedisStore.client, logger = console } = {}) {
    this.redis = redis;
    this.logger = logger;
    this.keys = {
      configSet: 'channels:config',
      activeSet: 'channels:active',
      channelKey: (id) => `channels:${id}`,
    };
  }

  async saveChannelConfig(channel) {
    if (!channel || !channel.channelId) throw new Error('channel.channelId required');
    const key = this.keys.channelKey(channel.channelId);
    // Store channel as hash of string values; store arrays as JSON
    const payload = {};
    for (const [k, v] of Object.entries(channel)) {
      payload[k] = v == null ? '' : (typeof v === 'string' ? v : JSON.stringify(v));
    }
    await this.redis.hSet(key, payload);
    await this.redis.sAdd(this.keys.configSet, channel.channelId);
    return true;
  }

  async getChannelConfig(channelId) {
    const key = this.keys.channelKey(channelId);
    const map = await this.redis.hGetAll(key);
    if (!map || Object.keys(map).length === 0) return null;
    // parse values (attempt JSON.parse)
    const out = {};
    for (const [k, v] of Object.entries(map)) {
      try {
        out[k] = JSON.parse(v);
      } catch (e) {
        out[k] = v;
      }
    }
    return out;
  }

  async deleteChannelConfig(channelId) {
    const key = this.keys.channelKey(channelId);
    await this.redis.del(key);
    await this.redis.sRem(this.keys.configSet, channelId);
    await this.redis.sRem(this.keys.activeSet, channelId);
    return true;
  }

  async listChannels() {
    const ids = await this.redis.sMembers(this.keys.configSet) || [];
    const out = [];
    for (const id of ids) {
      const cfg = await this.getChannelConfig(id);
      if (cfg) out.push(cfg);
      else await this.redis.sRem(this.keys.configSet, id); // cleanup stale
    }
    return out;
  }

  async setActive(channelId, enabled = true) {
    if (enabled) await this.redis.sAdd(this.keys.activeSet, channelId);
    else await this.redis.sRem(this.keys.activeSet, channelId);
    return enabled;
  }

  async isActive(channelId) {
    const isMember = await this.redis.sIsMember(this.keys.activeSet, channelId);
    return isMember === 1 || isMember === true;
  }

  async listActiveChannels() {
    const ids = await this.redis.sMembers(this.keys.activeSet) || [];
    const out = [];
    for (const id of ids) {
      const cfg = await this.getChannelConfig(id);
      if (cfg) out.push(cfg);
      else await this.redis.sRem(this.keys.activeSet, id);
    }
    return out;
  }
}
