// lib/data/models/dashboard_state.dart

import 'stream_status.dart';
import '../../data/models/market.dart';
import '../../data/models/layout_model.dart';
import '../../data/models/preset.dart';

class DashboardState {
  final StreamStatus streamStatus;
  final List<Market> markets;
  final List<LayoutModel> layouts;
  final List<Preset> presets;

  DashboardState({
    required this.streamStatus,
    required this.markets,
    required this.layouts,
    required this.presets,
  });

  factory DashboardState.empty() => DashboardState(
        streamStatus: StreamStatus.offline(),
        markets: const [],
        layouts: const [],
        presets: const [],
      );
}