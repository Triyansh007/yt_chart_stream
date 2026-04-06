//: lib/services/mock_service.dart
// A thin wrapper to provide mock repositories in one place.
// Swap these for real repository implementations when backend is ready.

import '../repositories/mock/mock_repositories.dart';
import '../repositories/stream_repository.dart';
import '../repositories/market_repository.dart';
import '../repositories/layout_repository.dart';
import '../repositories/preset_repository.dart';

class MockService {
  final StreamRepository streamRepository = MockStreamRepository();
  final MarketRepository marketRepository = MockMarketRepository();
  final LayoutRepository layoutRepository = MockLayoutRepository();
  final PresetRepository presetRepository = MockPresetRepository();
}