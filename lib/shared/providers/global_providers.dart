//: lib/shared/providers/global_providers.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../services/mock_service.dart';
import '../../repositories/stream_repository.dart';
import '../../repositories/market_repository.dart';
import '../../repositories/layout_repository.dart';
import '../../repositories/preset_repository.dart';
import '../../repositories/mock/mock_repositories.dart';

// Single place to provide repositories. Swap mock implementations for real ones later.

final mockServiceProvider = Provider<MockService>((ref) => MockService());

// Repositories
final streamRepositoryProvider = Provider<StreamRepository>((ref) => ref.read(mockServiceProvider).streamRepository);
final marketRepositoryProvider = Provider<MarketRepository>((ref) => ref.read(mockServiceProvider).marketRepository);
final layoutRepositoryProvider = Provider<LayoutRepository>((ref) => ref.read(mockServiceProvider).layoutRepository);
final presetRepositoryProvider = Provider<PresetRepository>((ref) => ref.read(mockServiceProvider).presetRepository);