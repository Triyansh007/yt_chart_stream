// lib/repositories/mock/mock_repositories.dart

import 'dart:async';
import '../../data/models/stream_status.dart';
import '../../data/models/market.dart';
import '../../data/models/layout_model.dart';
import '../../data/models/preset.dart';
import '../../repositories/stream_repository.dart';
import '../../repositories/market_repository.dart';
import '../../repositories/layout_repository.dart';
import '../../repositories/preset_repository.dart';

class MockStreamRepository implements StreamRepository {
  StreamStatus _status = StreamStatus.offline();

  MockStreamRepository() {
    _status = StreamStatus(live: false, dryRun: false, health: StreamHealth.offline, message: 'Initialized offline');
  }

  @override
  Future<StreamStatus> fetchStatus() async {
    await Future.delayed(const Duration(milliseconds: 300));
    return _status;
  }

  @override
  Future<StreamStatus> startStream({bool dryRun = false}) async {
    await Future.delayed(const Duration(milliseconds: 500));
    _status = StreamStatus(live: true, dryRun: dryRun, health: StreamHealth.healthy, message: dryRun ? 'Dry run active' : 'Live streaming');
    return _status;
  }

  @override
  Future<StreamStatus> stopStream() async {
    await Future.delayed(const Duration(milliseconds: 500));
    _status = StreamStatus(live: false, dryRun: false, health: StreamHealth.offline, message: 'Stopped by operator');
    return _status;
  }

  @override
  Future<StreamStatus> toggleDryRun(bool enable) async {
    await Future.delayed(const Duration(milliseconds: 200));
    _status = _status.copyWith(dryRun: enable, message: enable ? 'Dry run enabled' : 'Dry run disabled', live: _status.live);
    return _status;
  }
}

class MockMarketRepository implements MarketRepository {
  List<Market> _markets = [
    const Market(id: 'btc', name: 'Bitcoin', type: 'crypto'),
    const Market(id: 'eth', name: 'Ethereum', type: 'crypto'),
    const Market(id: 'forex_eur_usd', name: 'EUR/USD', type: 'forex'),
    const Market(id: 'stock_aapl', name: 'AAPL', type: 'stock'),
    const Market(id: 'mcx_gold', name: 'MCX Gold', type: 'MCX'),
  ];

  @override
  Future<List<Market>> fetchMarkets() async {
    await Future.delayed(const Duration(milliseconds: 300));
    return _markets;
  }

  @override
  Future<List<Market>> toggleMarket(String marketId, bool enable) async {
    _markets = _markets.map((m) => m.id == marketId ? Market(id: m.id, name: m.name, type: m.type, enabled: enable) : m).toList();
    await Future.delayed(const Duration(milliseconds: 200));
    return _markets;
  }
}

class MockLayoutRepository implements LayoutRepository {
  final List<LayoutModel> _layouts = [
    const LayoutModel(id: 'single', name: 'Single Chart', description: 'One large chart', columns: 1),
    const LayoutModel(id: 'two', name: 'Two Columns', description: 'Two side-by-side charts', columns: 2),
    const LayoutModel(id: 'watchlist', name: 'Watchlist', description: 'List + mini charts', columns: 1),
  ];

  @override
  Future<List<LayoutModel>> fetchLayouts() async {
    await Future.delayed(const Duration(milliseconds: 300));
    return _layouts;
  }

  @override
  Future<void> applyLayout(String layoutId) async {
    await Future.delayed(const Duration(milliseconds: 200));
    // no-op for mock
  }
}

class MockPresetRepository implements PresetRepository {
  final List<Preset> _presets = [
    const Preset(id: 'preset_1', name: 'Morning Market', notes: 'Focus: US markets'),
    const Preset(id: 'preset_2', name: 'Crypto Blitz', notes: 'High volatility setup'),
  ];

  @override
  Future<List<Preset>> fetchPresets() async {
    await Future.delayed(const Duration(milliseconds: 200));
    return _presets;
  }

  @override
  Future<void> applyPreset(String presetId) async {
    await Future.delayed(const Duration(milliseconds: 200));
    // no-op
  }
}