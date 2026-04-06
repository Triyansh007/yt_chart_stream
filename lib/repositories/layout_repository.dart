//lib/repositories/layout_repository.dart

import '../data/models/layout_model.dart';

abstract class LayoutRepository {
  Future<List<LayoutModel>> fetchLayouts();
  Future<void> applyLayout(String layoutId);
}