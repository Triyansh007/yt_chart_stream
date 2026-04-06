// lib/features/presets/presets_screen.dart

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'presets_controller.dart';
import '../../shared/widgets/rounded_card.dart';

class PresetsScreen extends ConsumerWidget {
  const PresetsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(presetsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Presets')),
      body: async.when(
        data: (presets) => ListView.separated(
          padding: const EdgeInsets.all(12),
          separatorBuilder: (_, __) => const SizedBox(height: 8),
          itemCount: presets.length,
          itemBuilder: (context, index) {
            final p = presets[index];
            return RoundedCard(
              child: ListTile(
                title: Text(p.name),
                subtitle: Text(p.notes),
                trailing: ElevatedButton(onPressed: () => ref.read(presetsProvider.notifier).applyPreset(p.id), child: const Text('Apply')),
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, st) => Center(child: Text('Error: $e')),
      ),
    );
  }
}