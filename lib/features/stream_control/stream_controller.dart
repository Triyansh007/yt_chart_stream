// lib/features/stream_control/stream_controller.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/stream_status.dart';
import '../../repositories/stream_repository.dart';
import '../../shared/providers/global_providers.dart';

final streamControllerProvider = StateNotifierProvider<StreamControllerNotifier, AsyncValue<StreamStatus>>(
  (ref) => StreamControllerNotifier(ref),
);

class StreamControllerNotifier extends StateNotifier<AsyncValue<StreamStatus>> {
  final Ref ref;
  StreamControllerNotifier(this.ref) : super(const AsyncValue.loading()) {
    refresh();
  }

  Future<void> refresh() async {
    state = const AsyncValue.loading();
    try {
      final repo = ref.read(streamRepositoryProvider);
      final s = await repo.fetchStatus();
      state = AsyncValue.data(s);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> start({bool dryRun = false}) async {
    state = const AsyncValue.loading();
    final repo = ref.read(streamRepositoryProvider);
    final s = await repo.startStream(dryRun: dryRun);
    state = AsyncValue.data(s);
  }

  Future<void> stop() async {
    state = const AsyncValue.loading();
    final repo = ref.read(streamRepositoryProvider);
    final s = await repo.stopStream();
    state = AsyncValue.data(s);
  }

  Future<void> toggleDryRun(bool enable) async {
    final repo = ref.read(streamRepositoryProvider);
    final s = await repo.toggleDryRun(enable);
    state = AsyncValue.data(s);
  }
}