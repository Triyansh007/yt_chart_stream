// src/broadcast/symbolSelector.js
'use strict';

const EventEmitter = require('events');

/**
 * SymbolSelector
 * Manages selected symbols for each market.
 *
 * Emits:
 *  - 'symbolAdded' { market, symbol }
 *  - 'symbolRemoved' { market, symbol }
 */
class SymbolSelector extends EventEmitter {
  constructor(options = {}) {
    super();
    this.logger = options.logger || console;
    // Map market -> Set(symbols)
    this._symbols = {
      crypto: new Set(),
      forex: new Set(),
      mcx: new Set(),
      stocks: new Set(),
    };
  }

  _ensureMarket(market) {
    const m = market.toString().toLowerCase();
    if (!this._symbols[m]) this._symbols[m] = new Set();
    return m;
  }

  addSymbol(market, symbol) {
    if (!market || !symbol) throw new Error('market and symbol are required');
    const m = this._ensureMarket(market);
    const s = symbol.toString().toUpperCase();
    const set = this._symbols[m];
    if (!set.has(s)) {
      set.add(s);
      this.emit('symbolAdded', { market: m, symbol: s });
    }
    return Array.from(set);
  }

  removeSymbol(market, symbol) {
    if (!market || !symbol) throw new Error('market and symbol are required');
    const m = market.toString().toLowerCase();
    const s = symbol.toString().toUpperCase();
    const set = this._symbols[m] || new Set();
    if (set.has(s)) {
      set.delete(s);
      this.emit('symbolRemoved', { market: m, symbol: s });
    }
    return Array.from(set);
  }

  listSymbols(market) {
    const m = market.toString().toLowerCase();
    const set = this._symbols[m];
    return set ? Array.from(set) : [];
  }

  getAll() {
    const out = {};
    for (const [k, set] of Object.entries(this._symbols)) {
      out[k] = new Set(Array.from(set));
    }
    return out;
  }
}

module.exports = SymbolSelector;
