// src/stream/scenes/ruleEngine.js
// ESM skeleton for the Rule Engine

/**
 * RuleEngine
 * - Subscribes to Redis candle streams (market:candles:{tf})
 * - Evaluates technical rules (EMA cross, RSI extreme, volume spike)
 * - Publishes AlertEvents into Redis stream 'alerts'
 *
 * Design:
 * - Uses Redis Streams consumer groups for scaling across multiple rule workers
 * - Heavily relies on injected TA service (indicators) and a small in-memory / redis-backed state
 * - Does not implement full rule logic here: provides hooks and method stubs
 */

export default class RuleEngine {
  /**
   * @param {Object} deps
   * @param {import('redis').RedisClientType} deps.redis
   * @param {object} deps.taService - provides EMA, RSI, volume analytics
   * @param {object} deps.logger
   * @param {object} deps.config - {streamKeyPrefix, consumerGroup, consumerName, timeframes}
   */
  constructor({ redis, taService, logger = console, config = {} } = {}) {
    if (!redis) throw new Error('redis client required');
    this.redis = redis;
    this.ta = taService;
    this.logger = logger;
    this.config = Object.assign({ streamKeyPrefix: 'market:candles', consumerGroup: 'rule-engine-cg', consumerName: process.env.INSTANCE_ID || 'rule-engine', timeframes: ['1m'] }, config);

    this._running = false;
  }

  async start() {
    this._running = true;
    // Create consumer group for each timeframe stream
    for (const tf of this.config.timeframes) {
      const key = `${this.config.streamKeyPrefix}:${tf}`;
      try {
        await this.redis.xGroupCreate(key, this.config.consumerGroup, '$', { MKSTREAM: true });
      } catch (e) {
        // ignore existing group
        this.logger.debug && this.logger.debug({ e }, 'xGroupCreate');
      }
      // start read loop per timeframe
      this._readLoopForTf(tf, key).catch((err) => this.logger.error({ err, tf }, 'tf read loop error'));
    }
  }

  stop() {
    this._running = false;
  }

  async _readLoopForTf(tf, key) {
    while (this._running) {
      try {
        const resp = await this.redis.xReadGroup(this.config.consumerGroup, this.config.consumerName, { key, id: '>' }, { COUNT: 25, BLOCK: 5000 });
        if (!resp) continue;
        for (const streamResp of resp) {
          const messages = streamResp.messages || [];
          for (const message of messages) {
            try {
              // message.message contains candle fields
              await this._processCandle(tf, message.id, message.message);
              await this.redis.xAck(key, this.config.consumerGroup, message.id);
            } catch (err) {
              this.logger.error({ err, msgId: message.id }, 'failed processing candle');
            }
          }
        }
      } catch (e) {
        this.logger.error({ e }, 'rule engine read loop error');
        await new Promise((res) => setTimeout(res, 1000));
      }
    }
  }

  async _processCandle(tf, id, candle) {
    // Candle expected fields: symbol, market, open, high, low, close, volume, ts
    // Convert values as needed
    // 1) Update indicator state (this.ta)
    // 2) Evaluate rules: EMA cross, RSI extreme, volume spike
    // 3) For each rule triggered, call publishAlert

    // Example stub flow:
    const symbol = candle.symbol || candle.SYMBOL || null;
    const market = candle.market || candle.MARKET || null;
    if (!symbol || !market) return;

    // 1) compute indicators (stub)
    const indicators = await this.ta.computeIndicators({ symbol, market, tf, candle });

    // 2) EMA cross detection stub
    const emaCross = this._detectEmaCross(indicators);
    if (emaCross) {
      await this.publishAlert({ symbol, market, rule: 'ema_cross', severity: 'warning', meta: { emaCross } });
    }

    // 3) RSI extreme detection stub
    const rsiExtreme = this._detectRsiExtreme(indicators);
    if (rsiExtreme) {
      await this.publishAlert({ symbol, market, rule: 'rsi_extreme', severity: 'warning', meta: { rsi: indicators.rsi } });
    }

    // 4) volume spike stub
    const volSpike = this._detectVolumeSpike(indicators);
    if (volSpike) {
      await this.publishAlert({ symbol, market, rule: 'volume_spike', severity: 'info', meta: { volume: candle.volume } });
    }
  }

  // Rule detection stubs (implement logic using taService results)
  _detectEmaCross(indicators) {
    // indicators expected to contain emaFast, emaSlow
    if (!indicators) return null;
    // return object describing cross or null
    return null;
  }

  _detectRsiExtreme(indicators) {
    // template stub
    return null;
  }

  _detectVolumeSpike(indicators) {
    return null;
  }

  /**
   * Publish an AlertEvent to the alerts stream
   * @param {Object} alert - { symbol, market, rule, severity, meta }
   */
  async publishAlert(alert) {
    const alertsStream = 'alerts';
    const event = Object.assign({ id: `alert:${Date.now()}:${Math.random().toString(36).slice(2,8)}`, ts: new Date().toISOString() }, alert);
    // Redis XADD: add flattened fields
    const flattened = [];
    for (const [k, v] of Object.entries(event)) {
      flattened.push(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
    try {
      await this.redis.xAdd(alertsStream, '*', flattened);
      this.logger.info({ event }, 'published alert');
    } catch (e) {
      this.logger.error({ e, event }, 'failed to publish alert');
    }
  }
}
