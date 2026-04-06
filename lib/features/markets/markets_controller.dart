// lib/features/markets/markets_controller.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/market.dart';
import '../../repositories/market_repository.dart';
import '../../shared/providers/global_providers.dart';

final marketsProvider = StateNotifierProvider<MarketsNotifier, AsyncValue<List<Market>>>(
  (ref) => MarketsNotifier(ref),
);

class MarketsNotifier extends StateNotifier<AsyncValue<List<Market>>> {
  final Ref ref;
  MarketsNotifier(this.ref) : super(const AsyncValue.loading()) {
    load();
  }

  Future<void> load() async {
    state = const AsyncValue.loading();
    try {
      final repo = ref.read(marketRepositoryProvider);
      final list = await repo.fetchMarkets();
      state = AsyncValue.data(list);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> toggleMarket(String id, bool enable) async {
    final repo = ref.read(marketRepositoryProvider);
    final updated = await repo.toggleMarket(id, enable);
    state = AsyncValue.data(updated);
  }
}