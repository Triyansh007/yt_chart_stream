// src/broadcast/marketController.js
'use strict';

const EventEmitter = require('events');

/**
 * MarketController
 * Responsible for enable/disable markets and maintaining market state.
 *
 * Markets supported by default: crypto, forex, mcx, stocks
 * You may add more markets by using enableMarket/disableMarket with other names.
 */
class MarketController extends EventEmitter {
  constructor(options = {}) {
    super();
    this.logger = options.logger || console;
    // Initialize supported markets with default disabled state
    this._markets = {
      crypto: false,
      forex: false,
      mcx: false,
      stocks: false,
    };
  }

  enableMarket(market) {
    if (!market) throw new Error('market is required');
    const normalized = market.toString().toLowerCase();
    const prev = this._markets[normalized] || false;
    this._markets[normalized] = true;
    if (!prev) this.emit('marketEnabled', normalized);
    return { market: normalized, enabled: true };
  }

  disableMarket(market) {
    if (!market) throw new Error('market is required');
    const normalized = market.toString().toLowerCase();
    const prev = this._markets[normalized] || false;
    this._markets[normalized] = false;
    if (prev) this.emit('marketDisabled', normalized);
    return { market: normalized, enabled: false };
  }

  isEnabled(market) {
    if (!market) return false;
    return !!this._markets[market.toString().toLowerCase()];
  }

  getAll() {
    // Return a shallow copy
    return Object.assign({}, this._markets);
  }
}

module.exports = MarketController;
