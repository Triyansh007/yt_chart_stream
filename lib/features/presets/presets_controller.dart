// lib/features/presets/presets_controller.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/preset.dart';
import '../../repositories/preset_repository.dart';
import '../../shared/providers/global_providers.dart';

final presetsProvider = StateNotifierProvider<PresetsNotifier, AsyncValue<List<Preset>>>(
  (ref) => PresetsNotifier(ref),
);

class PresetsNotifier extends StateNotifier<AsyncValue<List<Preset>>> {
  final Ref ref;
  PresetsNotifier(this.ref) : super(const AsyncValue.loading()) {
    load();
  }

  Future<void> load() async {
    state = const AsyncValue.loading();
    try {
      final repo = ref.read(presetRepositoryProvider);
      final list = await repo.fetchPresets();
      state = AsyncValue.data(list);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> applyPreset(String id) async {
    final repo = ref.read(presetRepositoryProvider);
    await repo.applyPreset(id);
  }
}