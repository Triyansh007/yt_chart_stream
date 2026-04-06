//lib/features/layouts/layouts_controller.dart

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/layout_model.dart';
import '../../repositories/layout_repository.dart';
import '../../shared/providers/global_providers.dart';

final layoutsProvider = StateNotifierProvider<LayoutsNotifier, AsyncValue<List<LayoutModel>>>(
  (ref) => LayoutsNotifier(ref),
);

class LayoutsNotifier extends StateNotifier<AsyncValue<List<LayoutModel>>> {
  final Ref ref;
  LayoutsNotifier(this.ref) : super(const AsyncValue.loading()) {
    load();
  }

  Future<void> load() async {
    state = const AsyncValue.loading();
    try {
      final repo = ref.read(layoutRepositoryProvider);
      final list = await repo.fetchLayouts();
      state = AsyncValue.data(list);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> apply(String id) async {
    final repo = ref.read(layoutRepositoryProvider);
    await repo.applyLayout(id);
    // Optionally refresh state / provide feedback
  }
}