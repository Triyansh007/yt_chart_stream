// lib/features/dashboard/dashboard_controller.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/dashboard_state.dart';
import '../../data/models/stream_status.dart';
import '../../data/models/market.dart';
import '../../data/models/layout_model.dart';
import '../../data/models/preset.dart';
import '../../repositories/stream_repository.dart';
import '../../repositories/market_repository.dart';
import '../../repositories/layout_repository.dart';
import '../../repositories/preset_repository.dart';
import '../../shared/providers/global_providers.dart';

final dashboardProvider = StateNotifierProvider<DashboardController, AsyncValue<DashboardState>>(
  (ref) => DashboardController(ref),
);

class DashboardController extends StateNotifier<AsyncValue<DashboardState>> {
  final Ref ref;
  DashboardController(this.ref) : super(const AsyncValue.loading()) {
    load();
  }

  Future<void> load() async {
    state = const AsyncValue.loading();
    try {
      final streamRepo = ref.read(streamRepositoryProvider);
      final marketRepo = ref.read(marketRepositoryProvider);
      final layoutRepo = ref.read(layoutRepositoryProvider);
      final presetRepo = ref.read(presetRepositoryProvider);

      final results = await Future.wait([
        streamRepo.fetchStatus(),
        marketRepo.fetchMarkets(),
        layoutRepo.fetchLayouts(),
        presetRepo.fetchPresets(),
      ]);

      final dashboard = DashboardState(
        streamStatus: results[0] as StreamStatus,
        markets: results[1] as List<Market>,
        layouts: results[2] as List<LayoutModel>,
        presets: results[3] as List<Preset>,
      );
      state = AsyncValue.data(dashboard);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }
}