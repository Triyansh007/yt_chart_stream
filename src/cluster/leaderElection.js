// src/cluster/leaderElection.js
'use strict';

const EventEmitter = require('events');
const RedisStore = require('../storage/RedisStore');

/**
 * LeaderElector
 * Simple Redis-based lease using SET key NX PX
 * Key: cluster:leader
 * Value: instanceId
 */
class LeaderElector extends EventEmitter {
  constructor({ instanceId, ttlMs = 10000, renewIntervalMs = 5000, logger = console } = {}) {
    super();
    if (!instanceId) throw new Error('instanceId required for LeaderElector');
    this.instanceId = instanceId;
    this.redis = RedisStore.client;
    this.ttlMs = ttlMs;
    this.renewIntervalMs = renewIntervalMs;
    this.logger = logger;

    this.leaderKey = 'cluster:leader';
    this._isLeader = false;
    this._timer = null;
  }

  async start() {
    // Try to acquire immediately
    await this.tryAcquire();
    // Start renew/try cycle
    this._timer = setInterval(() => this.tryAcquire().catch((e) => this.logger.warn({ e }, 'leader tryAcquire failed')), this.renewIntervalMs);
  }

  async stop() {
    if (this._timer) clearInterval(this._timer);
    // If we are leader, release
    try {
      const val = await this.redis.get(this.leaderKey);
      if (val === this.instanceId) {
        await this.redis.del(this.leaderKey);
      }
      this._isLeader = false;
      this.emit('lost');
    } catch (e) {
      this.logger.warn({ e }, 'error releasing leader lock');
    }
  }

  async tryAcquire() {
    try {
      // Try to set key if not exists with PX ttl
      const res = await this.redis.set(this.leaderKey, this.instanceId, { NX: true, PX: this.ttlMs });
      if (res === 'OK') {
        if (!this._isLeader) {
          this._isLeader = true;
          this.logger.info({ instanceId: this.instanceId }, 'acquired leadership');
          this.emit('acquired');
        }
        return true;
      }

      // If key exists and we are the owner, extend via PSETEX (use set with XX)
      const current = await this.redis.get(this.leaderKey);
      if (current === this.instanceId) {
        // Renew lease by setting PX with XX
        await this.redis.set(this.leaderKey, this.instanceId, { XX: true, PX: this.ttlMs });
        if (!this._isLeader) {
          this._isLeader = true;
          this.logger.info({ instanceId: this.instanceId }, 'leadership renewed');
          this.emit('acquired');
        }
        return true;
      }

      // Someone else is leader
      if (this._isLeader) {
        this._isLeader = false;
        this.logger.info({ currentLeader: current }, 'leadership lost');
        this.emit('lost');
      }
      return false;
    } catch (e) {
      this.logger.error({ e }, 'LeaderElector tryAcquire error');
      return false;
    }
  }

  isLeader() {
    return this._isLeader;
  }
}

module.exports = LeaderElector;
