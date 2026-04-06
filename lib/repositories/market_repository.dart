// lib/repositories/market_repository.dart

import '../data/models/market.dart';

abstract class MarketRepository {
  Future<List<Market>> fetchMarkets();
  Future<List<Market>> toggleMarket(String marketId, bool enable);
}