// lib/features/layouts/layouts_screen.dart

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'layouts_controller.dart';
import '../../shared/widgets/rounded_card.dart';

class LayoutsScreen extends ConsumerWidget {
  const LayoutsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(layoutsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Layouts')),
      body: async.when(
        data: (layouts) => ListView.builder(
          padding: const EdgeInsets.all(12),
          itemCount: layouts.length,
          itemBuilder: (context, index) {
            final l = layouts[index];
            return Padding(
              padding: const EdgeInsets.only(bottom: 8.0),
              child: RoundedCard(
                child: ListTile(
                  title: Text(l.name),
                  subtitle: Text(l.description),
                  trailing: ElevatedButton(onPressed: () => ref.read(layoutsProvider.notifier).apply(l.id), child: const Text('Apply')),
                ),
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